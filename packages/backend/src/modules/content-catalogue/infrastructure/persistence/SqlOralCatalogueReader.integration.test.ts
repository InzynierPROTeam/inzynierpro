import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { OralQuestionDrafts } from '~backend/modules/learning-content/public.js'
import { oralCategoryOn } from '~backend/modules/learning-content/testing/Editors.js'
import { LearningContentRepository } from '~backend/modules/learning-content/testing/LearningContentFixtureWrites.js'
import {
  examConfiguration,
  examRuntime,
  otherExamConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { OralCatalogueReader } from '../../application/ports/OralCatalogueReader.js'
import * as Statements from '../../testing/CatalogueFixtureStatements.js'
import * as World from '../../testing/CatalogueWorld.js'

const limit = PageLimit.make(10)

const idsOf = (page: { readonly data: ReadonlyArray<{ readonly questionId: string }> }) =>
  page.data.map(question => question.questionId)

const twoCategories = Effect.gen(function* () {
  const pathId = yield* pathOf(examConfiguration)
  const categoryId = yield* oralCategoryOn(pathId)
  const otherCategoryId = yield* oralCategoryOn(pathId)
  const question = { pathId, categoryId }

  const first = yield* World.oralQuestion({ ...question, position: 1, body: 'Czym jest wykop?' })
  const second = yield* World.oralQuestion({ ...question, position: 2, body: 'Czym jest nasyp?' })
  const third = yield* World.oralQuestion({ ...question, position: 3, body: 'Czym jest skarpa?' })

  const other = yield* World.oralQuestion({
    pathId,
    categoryId: otherCategoryId,
    position: 1,
    body: 'Czym jest strop?',
  })

  return { pathId, categoryId, otherCategoryId, first, second, third, other }
})

integration('SqlOralCatalogueReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('lists a category in its order, with neighbours taken from the whole category', () =>
      Effect.gen(function* () {
        const oralCatalogueReader = yield* OralCatalogueReader
        const { categoryId, first, second, third } = yield* twoCategories

        const all = yield* oralCatalogueReader.questions({
          categoryId,
          sortBy: 'position',
          sortDirection: 'asc',
          limit,
        })

        expect(idsOf(all)).toEqual([first.id, second.id, third.id])
        expect(all.data[0]).toMatchObject({
          previousQuestionId: null,
          nextQuestionId: second.id,
          body: 'Czym jest wykop?',
          state: 'published',
          draftState: 'none',
          pathCount: 1,
          openWorkItemCount: 0,
        })

        const narrowed = yield* oralCatalogueReader.questions({
          categoryId,
          search: ' NASYP ',
          limit,
        })

        expect(narrowed.data).toMatchObject([
          { questionId: second.id, previousQuestionId: first.id, nextQuestionId: third.id },
        ])
        expect(
          idsOf(
            yield* oralCatalogueReader.questions({
              categoryId,
              search: third.id.toUpperCase(),
              limit,
            }),
          ),
        ).toEqual([third.id])
      }),
    )

    it.effect('narrows by path, draft and open work, newest change first', () =>
      Effect.gen(function* () {
        const oralCatalogueReader = yield* OralCatalogueReader
        const oralQuestionDrafts = yield* OralQuestionDrafts
        const { pathId, categoryId, first, second, third, other } = yield* twoCategories
        const actorId = yield* World.account('Edyta Redaktor')
        const otherPathId = yield* pathOf(otherExamConfiguration)
        const task = yield* World.task('Sprawdź')
        const issue = yield* World.newUuid

        yield* oralQuestionDrafts.open(actorId, first.id)
        yield* Statements.insertTarget(task, 'oral_question', second.id)
        yield* Statements.insertTarget(task, 'knowledge_check', third.id)
        yield* Statements.insertIssue(issue, second.id)
        yield* Statements.insertReport({
          id: yield* World.newUuid,
          itemId: issue,
          pathId,
          type: 'oral_question',
          revisionId: second.revisionId,
        })

        const found = (filter: Parameters<typeof oralCatalogueReader.questions>[0]) =>
          oralCatalogueReader.questions({ categoryId, limit, ...filter }).pipe(Effect.map(idsOf))

        expect((yield* found({}))[0]).toBe(first.id)
        expect(yield* found({ state: 'draft' })).toEqual([first.id])
        expect(yield* found({ openWorkItems: 'with' })).toEqual([second.id])
        expect((yield* found({ openWorkItems: 'without' })).sort()).toEqual(
          [first.id, third.id].sort(),
        )
        expect((yield* found({ pathId })).length).toBe(3)
        expect(yield* found({ pathId: otherPathId })).toEqual([])
        expect(
          (yield* oralCatalogueReader.questions({ pathId, search: 'strop', limit })).data.map(
            row => row.questionId,
          ),
        ).toContain(other.id)
        expect(
          (yield* oralCatalogueReader.workItems(second.id, { limit })).data
            .map(item => item.id)
            .sort(),
        ).toEqual([task, issue].map(String).sort())
        expect((yield* oralCatalogueReader.workItems(first.id, { limit })).data).toEqual([])
      }),
    )

    it.effect('shows a question with its paths and the checks left to reapprove', () =>
      Effect.gen(function* () {
        const oralCatalogueReader = yield* OralCatalogueReader
        const learningContentRepository = yield* LearningContentRepository
        const transaction = yield* Transaction
        const { pathId, categoryId, first, second } = yield* twoCategories

        yield* World.knowledgeCheck(first, 'Pytanie kontrolne')
        yield* World.knowledgeCheck(second, 'Inne pytanie kontrolne')

        expect(Option.getOrThrow(yield* oralCatalogueReader.question(first.id))).toMatchObject({
          categoryId,
          position: 1,
          knowledgeChecksToReapprove: 0,
          publishedRevisionId: Option.some(first.revisionId),
          draftRevisionId: Option.none(),
          paths: [{ id: pathId, assigned: true }],
        })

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

        expect(Option.getOrThrow(yield* oralCatalogueReader.question(first.id))).toMatchObject({
          knowledgeChecksToReapprove: 1,
        })
        expect(Option.getOrThrow(yield* oralCatalogueReader.question(second.id))).toMatchObject({
          knowledgeChecksToReapprove: 0,
        })
        expect(
          yield* oralCatalogueReader.question(OralQuestionId.make(yield* World.newUuid)),
        ).toEqual(Option.none())
      }),
    )

    it.effect('shows a revision of its own question with how learners rated it', () =>
      Effect.gen(function* () {
        const oralCatalogueReader = yield* OralCatalogueReader
        const { first, second } = yield* twoCategories

        yield* Statements.insertSelfAssessments(first.revisionId, 'hard', 3)
        yield* Statements.insertSelfAssessments(first.revisionId, 'easy', 1)
        yield* Statements.insertSelfAssessments(second.revisionId, 'medium', 7)

        expect(
          Option.getOrThrow(yield* oralCatalogueReader.revision(first.id, first.revisionId)),
        ).toMatchObject({
          isCurrent: true,
          changeKind: Option.some('initial'),
          hardCount: 3,
          mediumCount: 0,
          easyCount: 1,
          references: [],
        })
        expect(yield* oralCatalogueReader.revision(second.id, first.revisionId)).toEqual(
          Option.none(),
        )
        expect(
          (yield* oralCatalogueReader.revisions(first.id, { limit })).data.map(
            row => row.revisionId,
          ),
        ).toEqual([first.revisionId])
      }),
    )

    it.effect('keeps structure changes and regional links of each question apart', () =>
      Effect.gen(function* () {
        const oralCatalogueReader = yield* OralCatalogueReader
        const learningContentRepository = yield* LearningContentRepository
        const { first, second } = yield* twoCategories
        const actorId = yield* World.account('Edyta Redaktor')
        const chambers = yield* oralCatalogueReader.chambers({ limit })
        const chamber = Arr.getUnsafe(chambers.data, 0)

        yield* Statements.insertReordering(first.id, actorId)
        yield* learningContentRepository.linkOralQuestionToChamber({
          questionId: first.id,
          districtChamberId: chamber.id,
          sourceKind: 'official',
        })

        expect(
          (yield* oralCatalogueReader.structureChanges(first.id, { limit })).data,
        ).toMatchObject([
          {
            kind: 'reordered',
            previousPosition: Option.some(2),
            position: Option.some(1),
            actorName: Option.some('Edyta Redaktor'),
            label: Option.none(),
          },
        ])
        expect((yield* oralCatalogueReader.regionalLinks(first.id, { limit })).data).toMatchObject([
          {
            districtChamberId: chamber.id,
            chamberName: chamber.name,
            recalledSetId: Option.none(),
          },
        ])
        expect((yield* oralCatalogueReader.structureChanges(second.id, { limit })).data).toEqual([])
        expect((yield* oralCatalogueReader.regionalLinks(second.id, { limit })).data).toEqual([])
      }),
    )

    it.effect('finds chambers by name or identifier', () =>
      Effect.gen(function* () {
        const oralCatalogueReader = yield* OralCatalogueReader
        const chamber = Arr.getUnsafe((yield* oralCatalogueReader.chambers({ limit })).data, 0)

        expect((yield* oralCatalogueReader.chambers({ id: chamber.id, limit })).data).toEqual([
          chamber,
        ])
        expect(
          (yield* oralCatalogueReader.chambers({ search: chamber.name.toUpperCase(), limit })).data,
        ).toContainEqual(chamber)
        expect(
          (yield* oralCatalogueReader.chambers({ search: 'nie ma takiej', limit })).meta.total,
        ).toBe(0)
      }),
    )

    it.effect('finds categories by name or identifier, each with its own paths', () =>
      Effect.gen(function* () {
        const oralCatalogueReader = yield* OralCatalogueReader
        const { pathId, categoryId, otherCategoryId } = yield* twoCategories
        const otherPathId = yield* pathOf(otherExamConfiguration)
        const elsewhere = yield* oralCategoryOn(otherPathId)

        expect(
          (yield* oralCatalogueReader.categories({ id: categoryId, limit })).data,
        ).toMatchObject([{ id: categoryId, paths: [{ id: pathId }] }])
        expect(
          (yield* oralCatalogueReader.categories({ search: elsewhere.toUpperCase(), limit })).data,
        ).toMatchObject([{ id: elsewhere, paths: [{ id: otherPathId }] }])
        expect(
          (yield* oralCatalogueReader.categories({ search: otherCategoryId, limit })).meta.total,
        ).toBe(1)
        expect(
          (yield* oralCatalogueReader.categories({ search: 'nie ma takiej', limit })).meta.total,
        ).toBe(0)
      }),
    )
  })
})
