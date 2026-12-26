import { expect } from '@effect/vitest'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect, Option } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import {
  otherOralExamConfiguration,
  publishOralExamRevision,
  shareOralExamQuestion,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { QuestionDetailsReader } from '../../../application/ports/QuestionDetailsReader.js'
import { atDay, daysIn, learnerOn, material, studyLearner } from '../../../testing/StudyLearner.js'

integration('SqlQuestionDetailsReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('reads a question of the path with the learner marks', () =>
      Effect.gen(function* () {
        const { learner, pathId, questions } = yield* studyLearner(1)
        const questionDetailsReader = yield* QuestionDetailsReader
        const questionId = questions[0]!.id

        const find = (id: typeof questionId) =>
          questionDetailsReader.find(
            learner.userId,
            pathId,
            id,
            Option.none(),
            studyDayOf(daysIn(0)),
          )

        yield* learner.mark(questionId)
        yield* learner.saveNote(questionId, 'mine')

        expect(yield* find(questionId)).toMatchObject(
          Option.some({ isFavorite: true, note: Option.some({ text: 'mine' }) }),
        )
        expect(yield* find(OralQuestionId.make(pathId))).toEqual(Option.none())
      }),
    )

    it.effect('tells the learner’s own history of the current wording on the path', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(1)
        const stranger = yield* learnerOn(pathId)
        const newcomer = yield* learnerOn(pathId)
        const elsewhere = yield* material(1, otherOralExamConfiguration)
        const questionDetailsReader = yield* QuestionDetailsReader
        const questionId = questions[0]!.id

        const studyAs = Effect.fnUntraced(function* (
          who: typeof learner,
          selfAssessment: OralSelfAssessment,
        ) {
          const { id } = yield* who.start(categoryId)

          yield* who.assess(id, 1, selfAssessment)
          yield* who.end(id)
        })

        const historyOn = (on: typeof pathId, { userId } = learner) =>
          questionDetailsReader
            .find(userId, on, questionId, Option.none(), studyDayOf(daysIn(1)))
            .pipe(Effect.map(found => Option.getOrThrow(found).learning))

        yield* studyAs(learner, 'hard')
        yield* atDay(1)
        yield* studyAs(learner, 'easy')
        yield* studyAs(stranger, 'medium')
        yield* shareOralExamQuestion(elsewhere.pathId, { id: questionId, categoryId })

        const nothing = {
          hardCount: 0,
          mediumCount: 0,
          easyCount: 0,
          lastSelfAssessment: Option.none(),
          reviewAvailableAt: Option.none(),
        }

        const here = yield* historyOn(pathId)

        expect(here).toMatchObject({
          hardCount: 1,
          mediumCount: 0,
          easyCount: 1,
          hasEarlierAttempts: false,
          lastSelfAssessment: Option.some({ rating: 'easy' }),
        })
        expect(Option.isSome(here.reviewAvailableAt)).toBe(true)
        expect(yield* historyOn(elsewhere.pathId)).toMatchObject(nothing)
        expect(yield* historyOn(pathId, newcomer)).toMatchObject(nothing)

        yield* publishOralExamRevision(questionId)

        expect(yield* historyOn(pathId)).toMatchObject({ ...nothing, hasEarlierAttempts: true })
      }),
    )
  })
})
