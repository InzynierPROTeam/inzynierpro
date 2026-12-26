import { expect } from '@effect/vitest'
import { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Duration, Effect, Option } from 'effect'
import {
  attachExamQuestion,
  examRuntime,
  otherExamConfiguration,
  pathOf,
  takeQuestionOffPaths,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { MockExamAttemptRepository } from '../../application/ports/MockExamAttemptRepository.js'
import * as ExamLearner from '../../testing/ExamLearner.js'
import { mockExamAttemptRepositoryContract } from '../../testing/MockExamAttemptRepositoryContract.js'
import {
  answer,
  finishAs,
  finishedFrom,
  publishedExam,
  publishedExamFor,
  startedAttempt,
} from '../../testing/StoredAttempts.js'

integration('SqlMockExamAttemptRepository', shared => {
  shared.layer(examRuntime)(it => {
    mockExamAttemptRepositoryContract(it, publishedExam(2))

    it.effect('freezes each choice with its correctness and the withdrawals of that moment', () =>
      Effect.gen(function* () {
        const mockExamAttemptRepository = yield* MockExamAttemptRepository
        const published = yield* publishedExam(3, 2)
        const key = yield* startedAttempt(published)

        yield* answer(published, key.attemptId, ['A', 'B', null])
        yield* withdrawExamQuestion(published.questions[1]!.revisionId)

        const running = Option.getOrThrow(yield* mockExamAttemptRepository.lock(key))

        const sheet = yield* mockExamAttemptRepository.freezeAnswerSheet(finishedFrom(running))

        yield* withdrawExamQuestion(published.questions[0]!.revisionId)

        const stillServed = Option.getOrThrow(
          yield* mockExamAttemptRepository.question(key.attemptId, AttemptQuestionPosition.make(1)),
        )

        expect(sheet).toMatchObject({
          blueprintPassThreshold: 2,
          sections: [{ position: 1, name: 'Section 1' }],
          questions: [
            { position: 1, isWithdrawn: false, answer: Option.some({ isCorrect: true }) },
            { position: 2, isWithdrawn: true, answer: Option.some({ isCorrect: false }) },
            { position: 3, isWithdrawn: false, answer: Option.none() },
          ],
        })
        expect(stillServed.isWithdrawn).toBe(false)
      }),
    )

    it.effect('counts only the passed full exams of the learner on the path', () =>
      Effect.gen(function* () {
        const mockExamAttemptRepository = yield* MockExamAttemptRepository
        const published = yield* publishedExam(1)
        const { userId, pathId } = published.attempt

        yield* finishAs(published, true)
        const failed = yield* finishAs(published, false)

        yield* finishAs(
          {
            ...published,
            attempt: { ...published.attempt, retryOf: Option.some(failed.attemptId) },
          },
          true,
        )

        expect(yield* mockExamAttemptRepository.countPassedFullExams(userId, pathId)).toBe(1)
      }),
    )

    it.effect('describes a finished attempt as the source of a retry', () =>
      Effect.gen(function* () {
        const mockExamAttemptRepository = yield* MockExamAttemptRepository
        const published = yield* publishedExam(1)
        const failed = yield* finishAs(published, false)
        const before = yield* mockExamAttemptRepository.retrySource(failed)

        yield* finishAs(
          {
            ...published,
            attempt: { ...published.attempt, retryOf: Option.some(failed.attemptId) },
          },
          false,
        )

        const source = {
          blueprintId: published.exam.blueprintId,
          blueprintVersion: published.exam.version,
          duration: Duration.minutes(10),
          isFinished: true,
          isRetry: false,
          passed: Option.some(false),
          hasFinishedRetry: false,
        }

        expect(before).toEqual(Option.some(source))
        expect(yield* mockExamAttemptRepository.retrySource(failed)).toEqual(
          Option.some({ ...source, hasFinishedRetry: true }),
        )
      }),
    )

    it.effect('retries what was not answered correctly and can still be asked', () =>
      Effect.gen(function* () {
        const mockExamAttemptRepository = yield* MockExamAttemptRepository
        const published = yield* publishedExam(4)
        const key = yield* startedAttempt(published)
        const [right, wrong, skipped, withdrawn] = published.questions

        yield* answer(published, key.attemptId, ['A', 'B', null, 'B'])
        yield* withdrawExamQuestion(withdrawn!.revisionId)

        const retryable = yield* mockExamAttemptRepository.retryableQuestions(key.attemptId)

        expect(retryable).toEqual(
          [wrong!, skipped!].map(question => ({
            section: 1,
            questionId: question.id,
            questionRevisionId: question.revisionId,
          })),
        )
        expect(retryable.map(({ questionId }) => questionId)).not.toContain(right!.id)
      }),
    )

    it.effect('retries nothing that was taken off the path', () =>
      Effect.gen(function* () {
        const mockExamAttemptRepository = yield* MockExamAttemptRepository
        const published = yield* publishedExam(1)
        const key = yield* startedAttempt(published)

        const { id } = published.questions[0]!

        yield* takeQuestionOffPaths({ id, documentId: published.documentId }, key.userId)
        yield* attachExamQuestion(yield* pathOf(otherExamConfiguration), published.documentId, id)

        expect(yield* mockExamAttemptRepository.retryableQuestions(key.attemptId)).toEqual([])
      }),
    )

    it.effect('deletes the attempts of one learner on one path', () =>
      Effect.gen(function* () {
        const mockExamAttemptRepository = yield* MockExamAttemptRepository
        const learner = yield* ExamLearner.onboardedLearner()
        const forgotten = yield* publishedExamFor(learner, 1)

        yield* learner.client.Preparation.CompleteOnboarding({
          payload: otherExamConfiguration,
        })

        const elsewhere = yield* publishedExamFor(learner, 1, 1, otherExamConfiguration)
        const stranger = yield* publishedExam(1)
        const forgottenKey = yield* finishAs(forgotten, true)
        const keptKeys = [yield* finishAs(elsewhere, true), yield* finishAs(stranger, true)]

        yield* mockExamAttemptRepository.deletePathAttempts(
          forgottenKey.userId,
          forgottenKey.pathId,
        )

        expect(yield* mockExamAttemptRepository.lock(forgottenKey)).toEqual(Option.none())

        for (const keptKey of keptKeys) {
          expect(Option.isSome(yield* mockExamAttemptRepository.lock(keptKey))).toBe(true)
        }
      }),
    )
  })
})
