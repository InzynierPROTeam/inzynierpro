import { expect } from '@effect/vitest'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect } from 'effect'
import { FetchHttpClient } from 'effect/http'
import { oralCategoryOn } from '~backend/modules/learning-content/testing/Editors.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as Visitors from '../testing/CatalogueVisitors.js'
import * as World from '../testing/CatalogueWorld.js'

const checkedQuestion = Effect.fnUntraced(function* (prompt: string) {
  const pathId = yield* pathOf(examConfiguration)
  const categoryId = yield* oralCategoryOn(pathId)

  const question = yield* World.oralQuestion({
    pathId,
    categoryId,
    position: 1,
    body: 'Czym jest wykop?',
  })

  const check = yield* World.knowledgeCheck(question, prompt)

  return { categoryId, question, check }
})

const questionId = OralQuestionId.make('0198a000-0000-7000-8000-000000000001')

const checkId = OralKnowledgeCheckId.make('0198a000-0000-7000-8000-000000000002')

integration('KnowledgeCheckCatalogueHandlers', shared => {
  shared.layer(FetchHttpClient.layer)(it => {
    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const client = yield* Visitors.signedOutClient

        expect(
          yield* Effect.flip(client.KnowledgeCheckCatalogue.ListKnowledgeChecks({ query: {} })),
        ).toEqual(new Unauthenticated())
      }),
    )
  })

  shared.layer(Visitors.catalogueRuntime)(it => {
    it.effect('refuses every read without a content permission', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.outsiderVisitor

        const reads = [
          Effect.flip(client.KnowledgeCheckCatalogue.ListKnowledgeChecks({ query: {} })),
          Effect.flip(
            client.KnowledgeCheckCatalogue.ListOralKnowledgeChecks({
              params: { questionId },
              query: {},
            }),
          ),
          Effect.flip(
            client.KnowledgeCheckCatalogue.ListKnowledgeCheckRevisions({
              params: { questionId, checkId },
              query: {},
            }),
          ),
        ]

        expect(yield* Effect.all(reads)).toEqual(reads.map(() => new StaffPermissionRequired()))
      }),
    )

    it.effect('lists the checks of the asked category and question', () =>
      Effect.gen(function* () {
        const { client } = yield* Visitors.editorVisitor
        const { categoryId, question, check } = yield* checkedQuestion('Wykop to nasyp.')

        yield* checkedQuestion('Strop to ściana.')

        expect(
          (yield* client.KnowledgeCheckCatalogue.ListKnowledgeChecks({ query: { categoryId } }))
            .data,
        ).toMatchObject([{ checkId: check.id, questionId: question.id, prompt: 'Wykop to nasyp.' }])

        const checks = yield* client.KnowledgeCheckCatalogue.ListOralKnowledgeChecks({
          params: { questionId: question.id },
          query: {},
        })

        expect(checks.data).toMatchObject([
          {
            checkId: check.id,
            published: { prompt: 'Wykop to nasyp.', explanation: { assets: [] } },
            draft: null,
          },
        ])

        const revisions = yield* client.KnowledgeCheckCatalogue.ListKnowledgeCheckRevisions({
          params: { questionId: question.id, checkId: check.id },
          query: {},
        })

        expect(revisions.data).toMatchObject([
          {
            revisionId: check.revisionId,
            prompt: 'Wykop to nasyp.',
            explanation: { assets: [] },
            withdrawnAt: null,
          },
        ])
      }),
    )
  })
})
