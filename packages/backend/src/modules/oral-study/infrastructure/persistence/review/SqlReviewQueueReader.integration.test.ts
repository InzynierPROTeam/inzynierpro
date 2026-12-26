import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { DateTime, Effect, Option } from 'effect'
import { studyDayOf, studyMomentAt } from '~backend/modules/learning/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import {
  addOralExamCategory,
  addOralExamQuestion,
  otherOralExamConfiguration,
  shareOralExamQuestion,
  withdrawOralExamQuestion,
} from '~backend/testing/OralExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReviewQueueReader } from '../../../application/ports/ReviewQueueReader.js'
import { daysIn, material, studyLearner } from '../../../testing/StudyLearner.js'

integration('SqlReviewQueueReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('queues the questions that fell due', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(2)
        const reviewQueueReader = yield* ReviewQueueReader
        const userId = learner.userId
        const inCategory = Option.some(categoryId)
        const { id } = yield* learner.start(categoryId)

        yield* learner.assess(id, 1, 'easy')
        yield* learner.assess(id, 2, 'hard')

        const queue = (days: number) =>
          reviewQueueReader.queue(
            userId,
            pathId,
            inCategory,
            studyMomentAt(daysIn(days)),
            Option.none(),
          )

        expect((yield* queue(0)).dueCount).toBe(0)
        expect((yield* queue(0)).nextDueAt).not.toEqual(Option.none())
        expect((yield* queue(60)).dueCount).toBe(2)

        const candidates = (days: number) =>
          reviewQueueReader.candidates(
            userId,
            pathId,
            inCategory,
            studyMomentAt(daysIn(days)),
            QuestionCount.make(5),
            Option.none(),
          )

        expect(yield* candidates(0)).toEqual([])
        expect(yield* candidates(60)).toEqual(
          [questions[1]!, questions[0]!].map(question => ({
            questionId: question.id,
            oralRevisionId: question.revisionId,
          })),
        )
      }),
    )

    it.effect('defers to the next study day and skips what left the scope', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(2)
        const elsewhere = yield* material(1, otherOralExamConfiguration)
        const otherCategoryId = yield* addOralExamCategory()
        const other = yield* addOralExamQuestion(pathId, otherCategoryId, 1)
        const reviewQueueReader = yield* ReviewQueueReader
        const userId = learner.userId

        for (const category of [categoryId, otherCategoryId]) {
          const { id, progress } = yield* learner.start(category)

          for (let position = 1; position <= progress.total; position++) {
            yield* learner.assess(id, position, 'hard')
          }

          yield* learner.end(id)
        }

        yield* shareOralExamQuestion(elsewhere.pathId, { id: questions[0]!.id, categoryId })

        const sameDay = studyMomentAt(DateTime.add(daysIn(0), { hours: 6 }))
        const later = studyMomentAt(daysIn(60))

        const queue = (scope: Option.Option<typeof categoryId>, moment: typeof later) =>
          reviewQueueReader.queue(userId, pathId, scope, moment, Option.none())

        expect(yield* queue(Option.none(), sameDay)).toEqual({
          dueCount: 0,
          nextDueAt: Option.some(studyDayOf(daysIn(0)).end),
        })
        expect((yield* queue(Option.none(), later)).dueCount).toBe(3)
        expect(
          (yield* reviewQueueReader.queue(
            userId,
            elsewhere.pathId,
            Option.none(),
            later,
            Option.none(),
          )).dueCount,
        ).toBe(0)
        expect((yield* queue(Option.some(otherCategoryId), later)).dueCount).toBe(1)
        expect(
          (yield* reviewQueueReader.candidates(
            userId,
            pathId,
            Option.some(otherCategoryId),
            later,
            QuestionCount.make(5),
            Option.none(),
          )).map(candidate => candidate.questionId),
        ).toEqual([other.id])

        yield* withdrawOralExamQuestion(other.revisionId)

        expect((yield* queue(Option.none(), later)).dueCount).toBe(2)
      }),
    )
  })
})
