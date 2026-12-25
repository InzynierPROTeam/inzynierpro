import { expect } from '@effect/vitest'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { Effect } from 'effect'
import { FetchHttpClient } from 'effect/http'
import {
  addExamDocument,
  examConfiguration,
  otherExamConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as Statements from '../testing/CatalogueFixtureStatements.js'
import * as Visitors from '../testing/CatalogueVisitors.js'
import * as World from '../testing/CatalogueWorld.js'

const twoQuestions = Effect.gen(function* () {
  const pathId = yield* pathOf(examConfiguration)
  const documentId = yield* addExamDocument(pathId)
  const otherPathId = yield* pathOf(otherExamConfiguration)
  const otherDocumentId = yield* addExamDocument(otherPathId)

  const question = yield* World.writtenQuestion({ pathId, documentId, body: 'Czym jest wykop?' })

  const other = yield* World.writtenQuestion({
    pathId: otherPathId,
    documentId: otherDocumentId,
    body: 'Czym jest nasyp?',
  })

  return { pathId, documentId, question, other }
})

const questionId = WrittenQuestionId.make('0198a000-0000-7000-8000-000000000001')
const revisionId = QuestionRevisionId.make('0198a000-0000-7000-8000-000000000002')

integration('WrittenCatalogueHandlers', shared => {
  shared.layer(FetchHttpClient.layer)(it => {
    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const client = yield* Visitors.signedOutClient

        expect(
          yield* Effect.flip(client.WrittenCatalogue.ListWrittenQuestions({ query: {} })),
        ).toEqual(new Unauthenticated())
      }),
    )
  })

  shared.layer(Visitors.catalogueRuntime)(it => {
    it.effect('refuses every read without a content permission', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.outsiderVisitor
        const params = { questionId }

        const reads = [
          Effect.flip(client.WrittenCatalogue.ListWrittenQuestions({ query: {} })),
          Effect.flip(client.WrittenCatalogue.GetWrittenQuestion({ params })),
          Effect.flip(client.WrittenCatalogue.ListWrittenRevisions({ params, query: {} })),
          Effect.flip(
            client.WrittenCatalogue.GetWrittenRevision({ params: { questionId, revisionId } }),
          ),
          Effect.flip(client.WrittenCatalogue.ListWrittenPathChanges({ params, query: {} })),
          Effect.flip(client.WrittenCatalogue.ListWrittenWorkItems({ params, query: {} })),
        ]

        expect(yield* Effect.all(reads)).toEqual(reads.map(() => new StaffPermissionRequired()))
      }),
    )

    it.effect('serves the asked question with its revisions and work items', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.editorVisitor
        const { pathId, documentId, question, other } = yield* twoQuestions
        const params = { questionId: question.id }
        const taskId = yield* World.task('Sprawdź odpowiedź')

        yield* Statements.insertTarget(taskId, 'written_question', question.id)

        const found = yield* client.WrittenCatalogue.ListWrittenQuestions({
          query: { documentId },
        })

        expect(found.data).toMatchObject([
          { questionId: question.id, body: 'Czym jest wykop?', openWorkItemCount: 1 },
        ])

        const details = yield* client.WrittenCatalogue.GetWrittenQuestion({ params })

        expect(details).toMatchObject({
          questionId: question.id,
          document: { id: documentId },
          publishedRevisionId: question.revisionId,
          draft: null,
        })
        expect(details.paths.filter(path => path.assigned).map(path => path.id)).toEqual([pathId])

        const revisions = yield* client.WrittenCatalogue.ListWrittenRevisions({
          params,
          query: {},
        })

        expect(revisions.data).toMatchObject([{ revisionId: question.revisionId, isCurrent: true }])

        const revision = yield* client.WrittenCatalogue.GetWrittenRevision({
          params: { questionId: question.id, revisionId: question.revisionId },
        })

        expect(revision).toMatchObject({ body: 'Czym jest wykop?', verification: null })
        expect(revision.explanation.assets).toEqual([])
        expect(
          (yield* client.WrittenCatalogue.ListWrittenPathChanges({ params, query: {} })).data,
        ).toEqual([])
        expect(
          (yield* client.WrittenCatalogue.ListWrittenWorkItems({ params, query: {} })).data,
        ).toMatchObject([{ kind: 'task', title: 'Sprawdź odpowiedź' }])
        expect(
          yield* Effect.flip(
            client.WrittenCatalogue.GetWrittenRevision({
              params: { questionId: question.id, revisionId: other.revisionId },
            }),
          ),
        ).toEqual(new CatalogueQuestionNotFound())
      }),
    )

    it.effect('has no answer for an unknown question', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.editorVisitor

        expect(
          yield* Effect.flip(
            client.WrittenCatalogue.GetWrittenQuestion({ params: { questionId } }),
          ),
        ).toEqual(new CatalogueQuestionNotFound())
      }),
    )

    it.effect('rejects a page of no rows', () =>
      Effect.gen(function* () {
        const { jar, baseUrl } = yield* Visitors.editorVisitor

        const response = yield* Effect.promise(() =>
          jar.fetch(new URL('/api/v1/admin/written-questions?limit=0', baseUrl)),
        )

        expect(response.status).toBe(400)
        expect(yield* Effect.promise(() => response.json())).toMatchObject({
          type: 'invalid_request',
        })
      }),
    )
  })
})
