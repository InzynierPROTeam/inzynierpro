import { expect } from '@effect/vitest'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'
import { anonymousClient, signedInVisitor } from '~backend/testing/TestVisitor.js'

const params = { id: WorkItemId.make('0190a000-0000-7000-8000-000000000001') }
const reasoning = 'Bez wpływu.'

const fragment = {
  beforeAddress: DocumentSectionAddress.make('art:1'),
  afterAddress: null,
}

const tagOf = <A, E extends { readonly _tag: string }, R>(operation: Effect.Effect<A, E, R>) =>
  Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

type Client = Effect.Success<typeof signedInVisitor>['client']

const refusals = ({ WorkReviews }: Client) =>
  Effect.all([
    tagOf(WorkReviews.GetReferenceCheck({ params })),
    tagOf(WorkReviews.DecideNoReferenceImpact({ params, payload: { fragment, reasoning } })),
    tagOf(WorkReviews.ConfirmReferenceCheck({ params, payload: { reasoning } })),
    tagOf(WorkReviews.GetEditionReview({ params })),
    tagOf(WorkReviews.ListEditionReviewChanges({ params, query: {} })),
    tagOf(WorkReviews.PublishReviewedEdition({ params })),
  ])

integration('the work review endpoints', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuse a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const tags = yield* refusals(yield* anonymousClient)

        expect(new Set(tags)).toEqual(new Set(['Unauthenticated']))
      }),
    )

    it.effect('refuse someone who may not handle work', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor
        const tags = yield* refusals(client)

        expect(new Set(tags)).toEqual(new Set(['StaffPermissionRequired']))
      }),
    )

    it.effect('report a work item that does not exist as a conflict', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor({
          role: staffRole,
          permissions: [workItemsHandlePermission],
        })

        expect(yield* refusals(client)).toEqual([
          'WorkConflict',
          'WorkConflict',
          'StaffPermissionRequired',
          'WorkConflict',
          'WorkConflict',
          'WorkConflict',
        ])
      }),
    )
  })
})
