import { expect } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  RecalledQuestionPosition,
  RecalledQuestionSetId,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import * as Editors from '~backend/modules/learning-content/testing/Editors.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'
import { anonymousClient, signedInVisitor } from '~backend/testing/TestVisitor.js'

const missing = '0190a000-0000-7000-8000-000000000001'

const params = {
  questionId: WrittenQuestionId.make(missing),
  revisionId: QuestionRevisionId.make(missing),
}

const publication = { version: QuestionDraftVersion.make(1), changeKind: null }

const question = {
  ...Editors.writtenContent('Pytanie'),
  documentId: ReferenceDocumentId.make(missing),
}

const recall = {
  itemId: WorkItemId.make(missing),
  sourceId: RecalledQuestionSetId.make(missing),
  position: RecalledQuestionPosition.make(1),
}

const tagOf = <A, E extends { readonly _tag: string }, R>(operation: Effect.Effect<A, E, R>) =>
  Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

type Client = Effect.Success<typeof signedInVisitor>['client']

const refusals = ({ WrittenDrafts }: Client) =>
  Effect.all([
    tagOf(WrittenDrafts.CreateWrittenQuestion({ payload: question })),
    tagOf(WrittenDrafts.OpenWrittenDraft({ params, query: {} })),
    tagOf(WrittenDrafts.PublishWrittenDraft({ params, payload: publication })),
    tagOf(WrittenDrafts.DiscardWrittenDraft({ params, query: { version: publication.version } })),
  ])

integration('the written draft endpoints', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuse a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const tags = yield* refusals(yield* anonymousClient)

        expect(new Set(tags)).toEqual(new Set(['Unauthenticated']))
      }),
    )

    it.effect('refuse someone who may not edit content', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor
        const tags = yield* refusals(client)

        expect(new Set(tags)).toEqual(new Set(['StaffPermissionRequired']))
      }),
    )

    it.effect('report what does not exist, and publishing to an editor who may not', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor({
          role: staffRole,
          permissions: [contentEditPermission],
        })

        expect(yield* refusals(client)).toEqual([
          'QuestionDocumentNotFound',
          'WrittenQuestionNotFound',
          'StaffPermissionRequired',
          'WrittenQuestionNotFound',
        ])
      }),
    )

    it.effect('refuse work on an item to someone who may not handle work', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor

        expect(
          yield* tagOf(
            client.WrittenDrafts.CreateWrittenQuestion({ payload: { ...question, recall } }),
          ),
        ).toBe('StaffPermissionRequired')
        expect(
          yield* tagOf(
            client.WrittenDrafts.OpenWrittenDraft({
              params,
              query: { workItemId: recall.itemId },
            }),
          ),
        ).toBe('StaffPermissionRequired')
      }),
    )

    it.effect('refuse an essential reference to a related topic', () =>
      Effect.gen(function* () {
        const { jar, baseUrl } = yield* Editors.editor
        const { documentId } = yield* Editors.pathWithDocument

        const create = (isCritical: boolean) =>
          Effect.promise(() =>
            jar.fetch(new URL('/api/v1/admin/written-questions', baseUrl), {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                ...question,
                documentId,
                references: [{ kind: 'topic', documentId, address: null, page: null, isCritical }],
              }),
            }),
          )

        expect((yield* create(true)).status).toBe(400)
        expect((yield* create(false)).ok).toBe(true)
      }),
    )

    it.effect('report a question, and a document it cites, that do not exist', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor
        const { documentId } = yield* Editors.pathWithDocument

        expect(
          yield* tagOf(client.WrittenDrafts.PublishWrittenDraft({ params, payload: publication })),
        ).toBe('WrittenQuestionNotFound')
        expect(
          yield* tagOf(
            client.WrittenDrafts.CreateWrittenQuestion({
              payload: {
                ...question,
                documentId,
                references: [
                  {
                    kind: 'direct_basis',
                    documentId: ReferenceDocumentId.make(missing),
                    address: null,
                    page: null,
                    isCritical: false,
                  },
                ],
              },
            }),
          ),
        ).toBe('QuestionReferenceDocumentUnknown')
      }),
    )
  })
})
