import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { studyMomentAt } from '~backend/modules/learning/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReviewQueueReader } from '../../application/ports/ReviewQueueReader.js'
import { daysIn, studyLearner } from '../../testing/StudyLearner.js'

integration('SqlReviewQueueReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('queues the questions that fell due', () =>
      Effect.gen(function* () {
        const { learner, pathId, categoryId, questions } = yield* studyLearner(2)
        const reviewQueueReader = yield* ReviewQueueReader
        const userId = learner.userId
        const inCategory = Option.some(categoryId)
        const { id } = yield* learner.start(categoryId)

        yield* learner.assess(id, 1, 'hard')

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
        expect((yield* queue(60)).dueCount).toBe(1)
        expect(
          yield* reviewQueueReader.candidates(
            userId,
            pathId,
            inCategory,
            studyMomentAt(daysIn(60)),
            QuestionCount.make(5),
            Option.none(),
          ),
        ).toEqual([{ questionId: questions[0]!.id, oralRevisionId: questions[0]!.revisionId }])
      }),
    )
  })
})
