import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import { studyMomentAt } from '~backend/modules/learning/public.js'
import { addExamDocument } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReviewQueueReader } from '../../application/ports/ReviewQueueReader.js'
import { adaptersRuntime } from '../../testing/StudyAdapters.js'
import { atDay, daysIn, studyLearner } from '../../testing/StudyLearner.js'

const count = (value: number) => QuestionCount.make(value)

integration('SqlReviewQueueReader', shared => {
  shared.layer(adaptersRuntime)(it => {
    it.effect('takes due questions by due time, not by their place in the material', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(3)
        const reviewQueueReader = yield* ReviewQueueReader
        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 3, false)
        yield* atDay(1)
        yield* learner.answer(session.id, 1, false)
        yield* atDay(2)
        yield* learner.answer(session.id, 2, false)

        const moment = studyMomentAt(daysIn(30))
        const inDocument = Option.some(documentId)
        const [first, second, third] = questions.map(({ id }) => id)

        expect(
          yield* reviewQueueReader.queue(learner.userId, pathId, inDocument, moment),
        ).toMatchObject({
          dueCount: 3,
        })

        const candidates = (limit: number) =>
          reviewQueueReader
            .candidates(learner.userId, pathId, inDocument, moment, count(limit))
            .pipe(Effect.map(found => found.map(({ questionId }) => questionId)))

        expect(yield* candidates(3)).toEqual([third, first, second])
        expect(yield* candidates(2)).toEqual([third, first])
      }),
    )

    it.effect('names the next due time and keeps to the asked document', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* studyLearner(1)
        const reviewQueueReader = yield* ReviewQueueReader
        const other = yield* addExamDocument(pathId)
        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)

        const today = yield* reviewQueueReader.queue(
          learner.userId,
          pathId,
          Option.some(documentId),
          studyMomentAt(daysIn(0)),
        )

        expect(today.dueCount).toBe(0)
        expect(Option.isSome(today.nextDueAt)).toBe(true)

        expect(
          yield* reviewQueueReader.queue(
            learner.userId,
            pathId,
            Option.some(other),
            studyMomentAt(daysIn(30)),
          ),
        ).toEqual({ dueCount: 0, nextDueAt: Option.none() })
      }),
    )
  })
})
