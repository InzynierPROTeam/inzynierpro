import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import {
  AttemptQuestionConflict,
  AttemptQuestionNotFound,
  AttemptQuestionWithdrawn,
  InvalidAttemptAnswer,
  MockExamAttemptNotFound,
  MockExamAttemptNotInProgress,
  MockExamAttemptPaused,
  MockExamRetryUnavailable,
  MockExamUnavailable,
} from '@inzpro/api-contracts/modules/mock-exams/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Cursor } from '@inzpro/domain/common/pagination'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { noExamBlueprint } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  AttemptQuestionPosition,
  initialAttemptQuestionVersion,
  MockExamAttemptId,
  noRetryQuestions,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import {
  examlessConfiguration,
  examRuntime,
  otherExamConfiguration,
  pathOf,
  publishExam,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { MockExamAttemptReader } from '../application/ports/MockExamAttemptReader.js'
import { MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as ExamLearner from '../testing/ExamLearner.js'

const unknownAttemptId = MockExamAttemptId.make(AttemptFixtures.uuid(996))

const unknownAnswerId = QuestionAnswerId.make(AttemptFixtures.uuid(995))

const invalidCursor = new InvalidRequest({ message: 'Invalid pagination cursor.' })

const notACursor = Cursor.make('bm90LWpzb24')

const draft = { answerId: unknownAnswerId, expectedVersion: initialAttemptQuestionVersion }

type Request = Effect.Effect<unknown, { readonly _tag: string }>

const failuresOf = (requests: ReadonlyArray<Request>) =>
  Effect.forEach(requests, request => request.pipe(Effect.asVoid, Effect.flip))

const everyEndpoint = (
  client: ExamLearner.Client,
  qualificationPathId: QualificationPathId,
): ReadonlyArray<Request> => {
  const mockExams = client.MockExams
  const path = { params: { qualificationPathId } }
  const attempt = { params: { qualificationPathId, attemptId: unknownAttemptId } }

  const question = {
    params: { ...attempt.params, position: AttemptQuestionPosition.make(1) },
  }

  return [
    mockExams.GetMockExamPreview(path),
    mockExams.StartMockExamAttempt(path),
    mockExams.GetLatestMockExamAttempt(path),
    mockExams.RetryMockExamAttempt(attempt),
    mockExams.GetMockExamAttempt(attempt),
    mockExams.GetAttemptQuestion(question),
    mockExams.SaveAttemptAnswer({ ...question, payload: draft }),
    mockExams.FlagAttemptQuestion({ ...question, payload: { isFlagged: true } }),
    mockExams.PauseMockExamAttempt(attempt),
    mockExams.ResumeMockExamAttempt(attempt),
    mockExams.FinishMockExamAttempt(attempt),
    mockExams.AbandonMockExamAttempt(attempt),
    mockExams.GetMockExamHistory({ ...path, query: {} }),
    mockExams.GetAttemptReview({ ...attempt, query: {} }),
  ]
}

const examLearner = Effect.fnUntraced(function* (drawn: number) {
  const exam = yield* publishExam({ sections: [{ drawn }], passThreshold: drawn })

  yield* ExamLearner.atMinute(0)

  const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

  return { learner, questions: exam.sections[0]!.questions }
})

type ExamTaker = Effect.Success<ReturnType<typeof examLearner>>['learner']

const overdueReads = [
  { name: 'the preview', read: (learner: ExamTaker) => learner.preview() },
  { name: 'the latest attempt', read: (learner: ExamTaker) => learner.latest() },
  { name: 'the history', read: (learner: ExamTaker) => learner.history() },
  {
    name: 'the attempt',
    read: (learner: ExamTaker, attemptId: MockExamAttemptId) => learner.read(attemptId),
  },
  {
    name: 'a question',
    read: (learner: ExamTaker, attemptId: MockExamAttemptId) => learner.question(attemptId, 1),
  },
  {
    name: 'the review',
    read: (learner: ExamTaker, attemptId: MockExamAttemptId) => learner.review(attemptId),
  },
]

integration('MockExamHandlers', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuses a visitor who is not signed in on every endpoint', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        }).pipe(Effect.provide(FetchHttpClient.layer))

        const requests = everyEndpoint(client, AttemptFixtures.attemptKey.pathId)
        const refusals = yield* failuresOf(requests)

        expect(refusals).toEqual(requests.map(() => new Unauthenticated()))
      }),
    )

    it.effect('denies the path of another learner on every endpoint', () =>
      Effect.gen(function* () {
        const { client } = yield* ExamLearner.onboardedLearner(otherExamConfiguration)
        const { learner } = yield* examLearner(1)

        const requests = everyEndpoint(client, learner.pathId)
        const refusals = yield* failuresOf(requests)

        expect(refusals).toEqual(requests.map(() => new PathAccessDenied()))
      }),
    )

    it.effect('says why neither an exam nor a retry can start', () =>
      Effect.gen(function* () {
        const examless = ExamLearner.onPath(
          yield* ExamLearner.onboardedLearner(examlessConfiguration),
          yield* pathOf(examlessConfiguration),
        )

        expect(yield* Effect.flip(examless.start())).toEqual(
          new MockExamUnavailable({ reason: noExamBlueprint }),
        )
        expect(yield* Effect.flip(examless.retry(unknownAttemptId))).toEqual(
          new MockExamRetryUnavailable({ reason: noRetryQuestions }),
        )
      }),
    )

    it.effect('finds nothing under an attempt that does not exist', () =>
      Effect.gen(function* () {
        const { learner } = yield* examLearner(1)
        const absent = unknownAttemptId

        expect(yield* learner.latest()).toBeNull()
        expect(yield* learner.read(absent)).toBeNull()
        expect(yield* learner.question(absent, 1)).toBeNull()
        expect(
          yield* failuresOf([
            learner.pause(absent),
            learner.resume(absent),
            learner.abandon(absent),
          ]),
        ).toEqual([1, 2, 3].map(() => new MockExamAttemptNotFound()))
        expect(yield* Effect.flip(learner.finish(absent))).toEqual(new MockExamAttemptNotFound())
        expect(yield* Effect.flip(learner.save(absent, 1, draft))).toEqual(
          new AttemptQuestionNotFound(),
        )
        expect(yield* Effect.flip(learner.flag(absent, 1, true))).toEqual(
          new AttemptQuestionNotFound(),
        )
      }),
    )

    it.effect('tells apart the ways a write of an answer is refused', () =>
      Effect.gen(function* () {
        const { learner, questions } = yield* examLearner(2)
        const { id } = yield* learner.start()
        const served = yield* learner.questions(id, 2)
        const [first, second] = served

        const withdrawn = questions.find(question => question.id === second!.questionId)!
        const saved = yield* learner.answer(id, 1, 'A')

        const stale = yield* Effect.flip(
          learner.save(id, 1, {
            answerId: first!.answers.find(answer => answer.id !== saved.selectedAnswerId)!.id,
            expectedVersion: first!.version,
          }),
        )

        const foreign = yield* Effect.flip(
          learner.save(id, 1, { ...draft, expectedVersion: saved.version }),
        )

        const beyond = yield* Effect.flip(learner.save(id, 3, draft))

        yield* withdrawExamQuestion(withdrawn.revisionId)

        const gone = yield* Effect.flip(
          learner.save(id, 2, {
            answerId: second!.answers[0]!.id,
            expectedVersion: second!.version,
          }),
        )

        expect(stale).toEqual(new AttemptQuestionConflict({ question: saved }))
        expect(foreign).toEqual(new InvalidAttemptAnswer())
        expect(beyond).toEqual(new AttemptQuestionNotFound())
        expect(gone).toEqual(new AttemptQuestionWithdrawn())
        expect(yield* learner.question(id, 3)).toBeNull()
      }),
    )

    it.effect('refuses the questions of a paused attempt and every write of a finished one', () =>
      Effect.gen(function* () {
        const { learner } = yield* examLearner(1)
        const { id } = yield* learner.start()

        expect(yield* learner.pause(id)).toMatchObject({ status: 'paused' })

        const whilePaused = yield* failuresOf([
          learner.question(id, 1),
          learner.save(id, 1, draft),
          learner.flag(id, 1, true),
        ])

        expect(yield* learner.resume(id)).toMatchObject({ status: 'in-progress' })
        expect((yield* learner.review(id)).data).toEqual([])
        expect(yield* learner.finish(id)).toMatchObject({ attempt: { status: 'finished' } })

        const afterwards = yield* failuresOf([
          learner.pause(id),
          learner.resume(id),
          learner.abandon(id),
          learner.save(id, 1, draft),
          learner.flag(id, 1, true),
        ])

        expect(whilePaused).toEqual(whilePaused.map(() => new MockExamAttemptPaused()))
        expect(afterwards).toEqual(afterwards.map(() => new MockExamAttemptNotInProgress()))
      }),
    )

    it.effect('rejects a page cursor it did not issue', () =>
      Effect.gen(function* () {
        const { learner } = yield* examLearner(1)

        expect(yield* Effect.flip(learner.history({ cursor: notACursor }))).toEqual(invalidCursor)
        expect(
          yield* Effect.flip(learner.review(unknownAttemptId, { cursor: notACursor })),
        ).toEqual(invalidCursor)
      }),
    )

    it.effect.each(overdueReads)('finishes an overdue attempt before showing $name', ({ read }) =>
      Effect.gen(function* () {
        const mockExamAttemptReader = yield* MockExamAttemptReader
        const { learner } = yield* examLearner(1)
        const { id } = yield* learner.start()

        yield* ExamLearner.atMinute(11)
        yield* read(learner, id)

        const stored = yield* mockExamAttemptReader.details({
          userId: learner.userId,
          pathId: learner.pathId,
          attemptId: id,
        })

        const { attempt } = Option.getOrThrow(stored)

        expect(MockExamAttempt.guards.Finished(attempt)).toBe(true)
        expect(attempt).toMatchObject({ endReason: timeExpiredAttempt })
      }),
    )
  })
})
