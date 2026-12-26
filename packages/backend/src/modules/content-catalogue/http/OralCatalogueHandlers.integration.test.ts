import { expect } from '@effect/vitest'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { Array as Arr, Effect } from 'effect'
import { FetchHttpClient } from 'effect/http'
import { oralCategoryOn } from '~backend/modules/learning-content/testing/Editors.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as Statements from '../testing/CatalogueFixtureStatements.js'
import * as Visitors from '../testing/CatalogueVisitors.js'
import * as World from '../testing/CatalogueWorld.js'

const twoCategories = Effect.gen(function* () {
  const pathId = yield* pathOf(examConfiguration)
  const categoryId = yield* oralCategoryOn(pathId)
  const otherCategoryId = yield* oralCategoryOn(pathId)

  const question = yield* World.oralQuestion({
    pathId,
    categoryId,
    position: 1,
    body: 'Czym jest wykop?',
  })

  const other = yield* World.oralQuestion({
    pathId,
    categoryId: otherCategoryId,
    position: 1,
    body: 'Czym jest nasyp?',
  })

  return { pathId, categoryId, question, other }
})

const questionId = OralQuestionId.make('0198a000-0000-7000-8000-000000000001')
const revisionId = OralRevisionId.make('0198a000-0000-7000-8000-000000000002')

integration('OralCatalogueHandlers', shared => {
  shared.layer(FetchHttpClient.layer)(it => {
    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const client = yield* Visitors.signedOutClient

        expect(yield* Effect.flip(client.OralCatalogue.ListOralQuestions({ query: {} }))).toEqual(
          new Unauthenticated(),
        )
      }),
    )
  })

  shared.layer(Visitors.catalogueRuntime)(it => {
    it.effect('refuses every read without a content permission', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.outsiderVisitor
        const params = { questionId }

        const reads = [
          Effect.flip(client.OralCatalogue.ListOralQuestions({ query: {} })),
          Effect.flip(client.OralCatalogue.GetOralQuestion({ params })),
          Effect.flip(client.OralCatalogue.ListOralRevisions({ params, query: {} })),
          Effect.flip(client.OralCatalogue.GetOralRevision({ params: { questionId, revisionId } })),
          Effect.flip(client.OralCatalogue.ListOralStructureChanges({ params, query: {} })),
          Effect.flip(client.OralCatalogue.ListOralWorkItems({ params, query: {} })),
          Effect.flip(client.OralCatalogue.ListOralRegionalLinks({ params, query: {} })),
          Effect.flip(client.OralCatalogue.ListOralCategories({ query: {} })),
          Effect.flip(client.OralCatalogue.ListOralChambers({ query: {} })),
        ]

        expect(yield* Effect.all(reads)).toEqual(reads.map(() => new StaffPermissionRequired()))
      }),
    )

    it.effect('serves the asked question with its revisions, category and work items', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.editorVisitor
        const { pathId, categoryId, question, other } = yield* twoCategories
        const params = { questionId: question.id }
        const taskId = yield* World.task('Sprawdź odpowiedź')

        yield* Statements.insertTarget(taskId, 'oral_question', question.id)

        const found = yield* client.OralCatalogue.ListOralQuestions({ query: { categoryId } })

        expect(found.data).toMatchObject([
          { questionId: question.id, body: 'Czym jest wykop?', openWorkItemCount: 1 },
        ])
        expect(yield* client.OralCatalogue.GetOralQuestion({ params })).toMatchObject({
          questionId: question.id,
          category: { id: categoryId },
          position: 1,
          publishedRevisionId: question.revisionId,
          draft: null,
        })
        expect(
          (yield* client.OralCatalogue.ListOralRevisions({ params, query: {} })).data,
        ).toMatchObject([{ revisionId: question.revisionId, isCurrent: true }])
        expect(
          yield* client.OralCatalogue.GetOralRevision({
            params: { questionId: question.id, revisionId: question.revisionId },
          }),
        ).toMatchObject({ revisionId: question.revisionId, verification: null })
        expect(
          (yield* client.OralCatalogue.ListOralStructureChanges({ params, query: {} })).data,
        ).toEqual([])
        expect(
          (yield* client.OralCatalogue.ListOralRegionalLinks({ params, query: {} })).data,
        ).toEqual([])
        expect(
          (yield* client.OralCatalogue.ListOralWorkItems({ params, query: {} })).data,
        ).toMatchObject([{ kind: 'task', title: 'Sprawdź odpowiedź' }])
        expect(
          (yield* client.OralCatalogue.ListOralCategories({ query: { id: categoryId } })).data,
        ).toMatchObject([{ id: categoryId, paths: [{ id: pathId }] }])

        const chamber = Arr.getUnsafe(
          (yield* client.OralCatalogue.ListOralChambers({ query: {} })).data,
          0,
        )

        expect(
          (yield* client.OralCatalogue.ListOralChambers({ query: { id: chamber.id } })).data,
        ).toEqual([chamber])
        expect(
          yield* Effect.flip(
            client.OralCatalogue.GetOralRevision({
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
          yield* Effect.flip(client.OralCatalogue.GetOralQuestion({ params: { questionId } })),
        ).toEqual(new CatalogueQuestionNotFound())
      }),
    )
  })
})
