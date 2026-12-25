import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { oralCategoryOn } from '~backend/modules/learning-content/testing/Editors.js'
import { LearningContentRepository } from '~backend/modules/learning-content/testing/LearningContentFixtureWrites.js'
import {
  examConfiguration,
  examRuntime,
  otherExamConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { KnowledgeCheckCatalogueReader } from '../../application/ports/KnowledgeCheckCatalogueReader.js'
import * as Statements from '../../testing/CatalogueFixtureStatements.js'
import * as World from '../../testing/CatalogueWorld.js'

const limit = PageLimit.make(10)

const twoQuestions = Effect.gen(function* () {
  const pathId = yield* pathOf(examConfiguration)
  const categoryId = yield* oralCategoryOn(pathId)
  const question = { pathId, categoryId }

  const first = yield* World.oralQuestion({ ...question, position: 1, body: 'Czym jest wykop?' })
  const second = yield* World.oralQuestion({ ...question, position: 2, body: 'Czym jest nasyp?' })

  const published = yield* World.knowledgeCheck(first, 'Wykop ma ściany')
  const unpublished = yield* World.knowledgeCheck(first, 'Wykop wymaga projektu', false)
  const other = yield* World.knowledgeCheck(second, 'Nasyp się zagęszcza')

  return { pathId, categoryId, first, second, published, unpublished, other }
})

integration('SqlKnowledgeCheckCatalogueReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('narrows checks by category, path, state, search and open work', () =>
      Effect.gen(function* () {
        const knowledgeCheckCatalogueReader = yield* KnowledgeCheckCatalogueReader
        const { pathId, categoryId, first, published, unpublished, other } = yield* twoQuestions
        const otherPathId = yield* pathOf(otherExamConfiguration)
        const task = yield* World.task('Sprawdź')

        yield* Statements.insertTarget(task, 'knowledge_check', other.id)
        yield* Statements.insertTarget(task, 'oral_question', first.id)

        const found = (filter: Parameters<typeof knowledgeCheckCatalogueReader.checks>[0]) =>
          knowledgeCheckCatalogueReader
            .checks({ categoryId, limit, ...filter })
            .pipe(Effect.map(page => page.data.map(check => check.checkId).sort()))

        const sorted = (...ids: ReadonlyArray<typeof published.id>) => [...ids].sort()

        expect(yield* found({})).toEqual(sorted(published.id, unpublished.id, other.id))
        expect(yield* found({ pathId })).toEqual(sorted(published.id, unpublished.id, other.id))
        expect(yield* found({ pathId: otherPathId })).toEqual([])
        expect(yield* found({ state: 'published' })).toEqual(sorted(published.id, other.id))
        expect(yield* found({ state: 'draft' })).toEqual([unpublished.id])
        expect(yield* found({ search: ' ZAGĘSZCZA ' })).toEqual([other.id])
        expect(yield* found({ search: unpublished.id.toUpperCase() })).toEqual([unpublished.id])
        expect(yield* found({ search: first.id })).toEqual(sorted(published.id, unpublished.id))
        expect(yield* found({ openWorkItems: 'with' })).toEqual([other.id])
        expect(yield* found({ openWorkItems: 'without' })).toEqual(
          sorted(published.id, unpublished.id),
        )
      }),
    )

    it.effect('asks to reapprove only published checks of a substantively changed question', () =>
      Effect.gen(function* () {
        const knowledgeCheckCatalogueReader = yield* KnowledgeCheckCatalogueReader
        const learningContentRepository = yield* LearningContentRepository
        const transaction = yield* Transaction
        const { categoryId, first, published } = yield* twoQuestions

        const toReapprove = knowledgeCheckCatalogueReader
          .checks({ categoryId, reapproval: 'required', limit })
          .pipe(Effect.map(page => page.data.map(check => check.checkId)))

        expect(yield* toReapprove).toEqual([])

        yield* transaction.run(
          learningContentRepository.publishOralRevision({
            questionId: first.id,
            revisionId: OralRevisionId.make(yield* World.newUuid),
            changeKind: 'substantive',
            body: paragraphs('Czym jest wykop otwarty?'),
            answer: paragraphs('Odpowiedź.'),
            references: [],
          }),
        )

        expect(yield* toReapprove).toEqual([published.id])
      }),
    )

    it.effect('shows the checks of one question with published and draft content', () =>
      Effect.gen(function* () {
        const knowledgeCheckCatalogueReader = yield* KnowledgeCheckCatalogueReader
        const { first, published, unpublished } = yield* twoQuestions
        const draftId = yield* World.newUuid

        yield* Statements.insertCheckDraft(published.revisionId, draftId, 'Nowe brzmienie')

        const page = yield* knowledgeCheckCatalogueReader.questionChecks(first.id, { limit })

        expect(page.meta.total).toBe(2)
        expect(page.data.map(check => check.checkId)).toEqual([published.id, unpublished.id])

        const [edited, fresh] = page.data

        expect(Option.getOrThrow(edited!.published)).toMatchObject({
          revisionId: published.revisionId,
          prompt: 'Wykop ma ściany',
          options: [
            { text: 'Prawda', isCorrect: true },
            { text: 'Fałsz', isCorrect: false },
          ],
        })
        expect(Option.getOrThrow(edited!.draft)).toMatchObject({
          revisionId: draftId,
          prompt: 'Nowe brzmienie',
          options: [],
        })
        expect(fresh!.published).toEqual(Option.none())
        expect(Option.getOrThrow(fresh!.draft).revisionId).toBe(unpublished.revisionId)
      }),
    )
  })
})
