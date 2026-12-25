import { expect } from '@effect/vitest'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'
import { anonymousClient, signedInVisitor } from '~backend/testing/TestVisitor.js'

const editionId = DocumentEditionId.make('0190a000-0000-7000-8000-000000000001')

const otherEditionId = DocumentEditionId.make('0190a000-0000-7000-8000-000000000002')

const editions = { fromEditionId: editionId, toEditionId: otherEditionId }

const tagOf = <A, E extends { readonly _tag: string }, R>(operation: Effect.Effect<A, E, R>) =>
  Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

type Client = Effect.Success<typeof signedInVisitor>['client']

const refusals = ({ SourceEditorial }: Client) =>
  Effect.all([
    tagOf(SourceEditorial.AnalyzeEditionImpact({ payload: editions })),
    tagOf(SourceEditorial.SetCurrentEdition({ params: { editionId } })),
  ])

integration('the source editorial endpoints', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuse a visitor who is not signed in', () =>
      Effect.gen(function* () {
        expect(yield* refusals(yield* anonymousClient)).toEqual([
          'Unauthenticated',
          'Unauthenticated',
        ])
      }),
    )

    it.effect('refuse someone without the permission to manage sources', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor

        expect(yield* refusals(client)).toEqual([
          'StaffPermissionRequired',
          'StaffPermissionRequired',
        ])
      }),
    )

    it.effect('report an edition that does not exist', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor({
          role: staffRole,
          permissions: [sourcesManagePermission],
        })

        expect(yield* refusals(client)).toEqual([
          'ReferenceDocumentNotFound',
          'ReferenceDocumentNotFound',
        ])
      }),
    )
  })
})
