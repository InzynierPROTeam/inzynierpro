import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { addOralExamCategory, addOralExamQuestion } from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StudyMaterialReader } from '../../../application/ports/StudyMaterialReader.js'
import { studyLearner } from '../../../testing/StudyLearner.js'

integration('SqlStudyMaterialReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('counts, lists and draws the questions of the path', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(2)
        const studyMaterialReader = yield* StudyMaterialReader
        const userId = learner.userId
        const round = LearningRoundNumber.make(1)
        const { id } = yield* learner.start(categoryId)

        const first = (yield* learner.question(id, 1))!
        yield* learner.assess(id, 1)

        const pool = { id: categoryId, availableQuestionCount: 2, completedQuestionCount: 1 }

        expect(yield* studyMaterialReader.learningRound(userId, pathId)).toMatchObject({
          round: 1,
          coveredQuestionCount: 1,
        })
        expect(
          yield* studyMaterialReader.category(userId, pathId, round, categoryId, Option.none()),
        ).toMatchObject(Option.some(pool))
        let page = yield* studyMaterialReader.categories(userId, pathId, round, {})
        const listed = [...page.data]

        while (page.meta.hasMore) {
          page = yield* studyMaterialReader.categories(userId, pathId, round, {
            cursor: page.meta.nextCursor,
          })
          listed.push(...page.data)
        }

        expect(listed).toContainEqual(expect.objectContaining(pool))
        expect(
          (yield* studyMaterialReader.categoryQuestions(userId, pathId, categoryId, {})).data,
        ).toMatchObject(questions.map(question => ({ questionId: question.id, hasNote: false })))
        expect(
          yield* studyMaterialReader.nextCategory(
            userId,
            pathId,
            { round, fromCategoryId: Option.none(), skipsStartCategory: false },
            Option.none(),
          ),
        ).not.toEqual(Option.none())
        expect(yield* studyMaterialReader.isPathQuestion(pathId, questions[0]!.id)).toBe(true)

        const drawn = yield* studyMaterialReader.sessionCandidates(
          userId,
          pathId,
          round,
          categoryId,
          QuestionCount.make(2),
          Option.none(),
          Option.none(),
        )

        expect(drawn.map(candidate => candidate.questionId)).toEqual([
          questions.find(question => question.id !== first.questionId)!.id,
          first.questionId,
        ])
      }),
    )

    it.effect('continues from the category the learner came from', () =>
      Effect.gen(function* () {
        const { learner, pathId } = yield* studyLearner(1)
        const studyMaterialReader = yield* StudyMaterialReader
        const added = []

        for (const position of [1, 2]) {
          const categoryId = yield* addOralExamCategory()

          yield* addOralExamQuestion(pathId, categoryId, position)
          added.push(categoryId)
        }

        for (const categoryId of added) {
          expect(
            yield* studyMaterialReader.nextCategory(
              learner.userId,
              pathId,
              {
                round: LearningRoundNumber.make(1),
                fromCategoryId: Option.some(categoryId),
                skipsStartCategory: false,
              },
              Option.none(),
            ),
          ).toMatchObject(Option.some({ id: categoryId }))
        }
      }),
    )
  })
})
