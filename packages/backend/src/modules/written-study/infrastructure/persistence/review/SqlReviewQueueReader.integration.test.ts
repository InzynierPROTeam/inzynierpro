import { expect } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { DateTime, Effect, Option } from 'effect'
import { studyMomentAt } from '~backend/modules/learning/public.js'
import { addExamDocument, examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReviewQueueReader } from '../../../application/ports/ReviewQueueReader.js'
import { atDay, daysIn, studyLearner } from '../../../testing/StudyLearner.js'

const count = (value: number) => QuestionCount.make(value)

integration('SqlReviewQueueReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('gives the golden selection of due questions, by due time and not by place', () =>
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

    it.effect('counts and draws a question from the very instant it is due', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* studyLearner(1)
        const reviewQueueReader = yield* ReviewQueueReader
        const session = yield* learner.start(documentId)
        const inDocument = Option.some(documentId)

        yield* learner.answer(session.id, 1)

        const queueAt = (at: DateTime.Utc) =>
          reviewQueueReader.queue(learner.userId, pathId, inDocument, studyMomentAt(at))

        const dueAt = Option.getOrThrow((yield* queueAt(daysIn(0))).nextDueAt)

        expect(yield* queueAt(dueAt)).toMatchObject({ dueCount: 1 })
        expect(yield* queueAt(DateTime.subtractDuration(dueAt, '1 millis'))).toMatchObject({
          dueCount: 0,
        })
        expect(
          yield* reviewQueueReader.candidates(
            learner.userId,
            pathId,
            inDocument,
            studyMomentAt(dueAt),
            count(1),
          ),
        ).toHaveLength(1)
      }),
    )

    it.effect('holds back a question answered today until the next study day', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* studyLearner(1)
        const reviewQueueReader = yield* ReviewQueueReader
        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1, false)

        const { today } = studyMomentAt(daysIn(0))
        const laterToday = DateTime.subtractDuration(today.end, '1 millis')

        expect(
          yield* reviewQueueReader.queue(
            learner.userId,
            pathId,
            Option.some(documentId),
            studyMomentAt(laterToday),
          ),
        ).toEqual({ dueCount: 0, nextDueAt: Option.some(today.end) })
      }),
    )
  })
})
