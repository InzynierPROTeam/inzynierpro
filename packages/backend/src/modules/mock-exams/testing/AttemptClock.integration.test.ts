import { expect } from '@effect/vitest'
import {
  MockExamAttemptNotFound,
  MockExamAttemptNotInProgress,
  MockExamRetryUnavailable,
  MockExamUnavailable,
} from '@inzpro/api-contracts/modules/mock-exams/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Array as Arr, DateTime, Effect, Exit, Option, Ref, Schedule } from 'effect'
import { mockExamAttemptPauses } from '~backend/database/tables/mock-exams.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import {
  examConfiguration,
  examRuntime,
  publishExam,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { lockTable, overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as AbandonAttemptCommand from '../application/AbandonAttemptCommand.js'
import * as FinishAttemptAtDeadlineCommand from '../application/FinishAttemptAtDeadlineCommand.js'
import * as FinishAttemptCommand from '../application/FinishAttemptCommand.js'
import {
  type AttemptDeadline,
  AttemptDeadlineScheduler,
} from '../application/ports/AttemptDeadlineScheduler.js'
import { MockExamAttemptReader } from '../application/ports/MockExamAttemptReader.js'
import * as ResumeAttemptCommand from '../application/ResumeAttemptCommand.js'
import * as StartAttemptCommand from '../application/StartAttemptCommand.js'
import * as StartRetryCommand from '../application/StartRetryCommand.js'
import { AttemptDeadlineQueue } from '../infrastructure/jobs/AttemptDeadlineQueue.js'
import { consumeAttemptDeadlines } from '../layers.js'
import * as ExamLearner from './ExamLearner.js'

const examLearner = Effect.gen(function* () {
  const exam = yield* publishExam({ sections: [{ drawn: 2 }], passThreshold: 1 })
  const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

  return { exam, learner }
})

const startedExam = Effect.gen(function* () {
  const { exam, learner } = yield* examLearner
  const attempt = yield* learner.start()

  yield* learner.answer(attempt.id, 1, 'A')

  const key = { userId: learner.userId, pathId: exam.pathId, attemptId: attempt.id }

  return { exam, learner, attempt, key }
})

type StartedExam = Effect.Success<typeof startedExam>

type MockExamAttemptReads = MockExamAttemptReader['Service']

type AttemptKey = StartedExam['key']

const runDeadlineJob = ({ key }: StartedExam, deadlineMinute = 10) =>
  FinishAttemptAtDeadlineCommand.execute({
    ...key,
    deadline: ExamLearner.minutesIn(deadlineMinute),
  })

const recordingDeadlines = Effect.fnUntraced(function* <A, E, R>(
  operation: Effect.Effect<A, E, R>,
) {
  const scheduled = yield* Ref.make<ReadonlyArray<AttemptDeadline>>([])

  const result = yield* Effect.provideService(operation, AttemptDeadlineScheduler, {
    schedule: deadline => Ref.update(scheduled, Arr.append(deadline)),
  })

  return { result, deadlines: yield* Ref.get(scheduled) }
})

const expiringOnUserLock = Effect.fnUntraced(function* <A, E, R>(
  operation: Effect.Effect<A, E, R>,
) {
  const userLockService = yield* UserLockService
  const businessClock = yield* BusinessClock

  return yield* Effect.provideService(operation, UserLockService, {
    ...userLockService,
    lockUser: userId =>
      businessClock
        .set(ExamLearner.minutesIn(11))
        .pipe(Effect.andThen(userLockService.lockUser(userId))),
  })
})

const refusingAfterEnqueue = Effect.fnUntraced(function* <A, E, R>(
  operation: Effect.Effect<A, E, R>,
) {
  const attemptDeadlineScheduler = yield* AttemptDeadlineScheduler
  const enqueued = yield* Ref.make<ReadonlyArray<AttemptDeadline>>([])

  const exit = yield* operation.pipe(
    Effect.provideService(AttemptDeadlineScheduler, {
      schedule: deadline =>
        attemptDeadlineScheduler
          .schedule(deadline)
          .pipe(
            Effect.andThen(Ref.update(enqueued, Arr.append(deadline))),
            Effect.andThen(Effect.die('refused after the deadline was enqueued')),
          ),
    }),
    Effect.exit,
  )

  return { exit, deadlines: yield* Ref.get(enqueued) }
})

const isJobPending = Effect.fnUntraced(function* ({ attemptId, deadline }: AttemptDeadline) {
  const attemptDeadlineQueue = yield* AttemptDeadlineQueue

  return yield* JobBacklogReader.use(jobBacklogReader =>
    jobBacklogReader.isPending({
      queue: attemptDeadlineQueue.name,
      id: `attempt-deadline:${attemptId}:${DateTime.formatIso(deadline)}`,
    }),
  )
})

const expiredResult = {
  status: 'finished',
  endReason: 'time-expired',
  finishedAt: ExamLearner.isoMinutesIn(10),
  result: { correct: 1, unanswered: 1, activeSeconds: 600 },
} as const

integration('the clock of a mock exam', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('schedules the deadline it shows when an attempt starts', () =>
      Effect.gen(function* () {
        const { exam, learner } = yield* examLearner

        const { result, deadlines } = yield* recordingDeadlines(
          StartAttemptCommand.execute(learner.userId, exam.pathId),
        )

        expect(deadlines).toEqual([
          {
            attemptId: result,
            userId: learner.userId,
            pathId: exam.pathId,
            deadline: ExamLearner.minutesIn(10),
          },
        ])
        expect(yield* learner.read(result)).toMatchObject({
          startedAt: ExamLearner.isoMinutesIn(0),
          deadline: ExamLearner.isoMinutesIn(10),
          serverTime: ExamLearner.isoMinutesIn(0),
          endReason: null,
        })
      }),
    )

    it.effect('leaves neither an attempt nor its job when a start fails after enqueueing', () =>
      Effect.gen(function* () {
        const { exam, learner } = yield* examLearner

        const { exit, deadlines } = yield* refusingAfterEnqueue(
          StartAttemptCommand.execute(learner.userId, exam.pathId),
        )

        expect(Exit.isFailure(exit)).toBe(true)
        expect(yield* learner.latest()).toBeNull()
        expect(yield* Effect.forEach(deadlines, isJobPending)).toEqual([false])

        const started = yield* learner.start()

        expect(
          yield* isJobPending({
            attemptId: started.id,
            userId: learner.userId,
            pathId: exam.pathId,
            deadline: ExamLearner.minutesIn(10),
          }),
        ).toBe(true)
      }),
    )

    it.effect('stays paused without a new job when a resume fails after enqueueing', () =>
      Effect.gen(function* () {
        const { learner, attempt, key } = yield* startedExam

        yield* ExamLearner.atMinute(2)
        yield* learner.pause(attempt.id)
        yield* ExamLearner.atMinute(5)

        const { exit, deadlines } = yield* refusingAfterEnqueue(ResumeAttemptCommand.execute(key))

        expect(Exit.isFailure(exit)).toBe(true)
        expect(yield* learner.read(attempt.id)).toMatchObject({ status: 'paused' })
        expect(yield* Effect.forEach(deadlines, isJobPending)).toEqual([false])

        yield* learner.resume(attempt.id)

        expect(yield* Effect.forEach(deadlines, isJobPending)).toEqual([true])
      }),
    )

    it.effect.each([
      {
        request: 'an answer',
        send: ({ learner, attempt }: StartedExam) =>
          Effect.flip(learner.answer(attempt.id, 2, 'A')),
      },
      {
        request: 'a flag',
        send: ({ learner, attempt }: StartedExam) => Effect.flip(learner.flag(attempt.id, 2, true)),
      },
      {
        request: 'a pause',
        send: ({ learner, attempt }: StartedExam) => Effect.flip(learner.pause(attempt.id)),
      },
      {
        request: 'a resume',
        send: ({ learner, attempt }: StartedExam) => Effect.flip(learner.resume(attempt.id)),
      },
      {
        request: 'an abandonment',
        send: ({ learner, attempt }: StartedExam) => Effect.flip(learner.abandon(attempt.id)),
      },
    ])('refuses $request after the deadline and finishes the exam', ({ send }) =>
      Effect.gen(function* () {
        const exam = yield* startedExam

        yield* ExamLearner.atMinute(11)

        const refused = yield* send(exam)

        expect(refused).toMatchObject(new MockExamAttemptNotInProgress())
        expect(yield* exam.learner.read(exam.attempt.id)).toMatchObject(expiredResult)
      }),
    )

    it.effect.each([
      {
        read: 'the attempt',
        send: ({ learner, attempt }: StartedExam) => learner.read(attempt.id),
      },
      {
        read: 'a question',
        send: ({ learner, attempt }: StartedExam) => learner.question(attempt.id, 1),
      },
      { read: 'the latest attempt', send: ({ learner }: StartedExam) => learner.latest() },
      { read: 'the preview', send: ({ learner }: StartedExam) => learner.preview() },
      { read: 'the history', send: ({ learner }: StartedExam) => learner.history() },
      {
        read: 'the review',
        send: ({ learner, attempt }: StartedExam) => learner.review(attempt.id),
      },
    ])('finishes an expired attempt before returning $read', ({ send }) =>
      Effect.gen(function* () {
        const exam = yield* startedExam

        yield* ExamLearner.atMinute(11)
        yield* send(exam)
        yield* ExamLearner.atMinute(0)

        expect(yield* exam.learner.read(exam.attempt.id)).toMatchObject(expiredResult)
      }),
    )

    it.effect('submits as out of time when finishing is requested too late', () =>
      Effect.gen(function* () {
        const { learner, attempt } = yield* startedExam

        yield* ExamLearner.atMinute(11)

        expect((yield* learner.finish(attempt.id)).attempt).toMatchObject(expiredResult)
      }),
    )

    it.effect('starts another attempt when the unfinished one has expired', () =>
      Effect.gen(function* () {
        const { learner, attempt } = yield* startedExam

        yield* ExamLearner.atMinute(11)

        const next = yield* learner.start()

        expect(next.id).not.toBe(attempt.id)
        expect(yield* learner.read(attempt.id)).toMatchObject(expiredResult)
      }),
    )

    it.effect('keeps the finished exam when the next one cannot start', () =>
      Effect.gen(function* () {
        const { exam, learner, attempt } = yield* startedExam

        yield* ExamLearner.atMinute(11)
        yield* withdrawExamQuestion(exam.sections[0]!.questions[0]!.revisionId)

        const refused = yield* Effect.flip(learner.start())
        yield* ExamLearner.atMinute(0)

        expect(refused).toBeInstanceOf(MockExamUnavailable)
        expect(yield* learner.read(attempt.id)).toMatchObject({ status: 'finished' })
      }),
    )

    it.effect('keeps the finished exam when it leaves nothing to retry', () =>
      Effect.gen(function* () {
        const { learner, attempt } = yield* startedExam

        yield* learner.answer(attempt.id, 2, 'A')
        yield* ExamLearner.atMinute(11)

        const refused = yield* Effect.flip(learner.retry(attempt.id))
        yield* ExamLearner.atMinute(0)

        expect(refused).toBeInstanceOf(MockExamRetryUnavailable)
        expect(yield* learner.read(attempt.id)).toMatchObject({ status: 'finished' })
      }),
    )

    it.effect('starts another exam when the unfinished one runs out while start waits', () =>
      Effect.gen(function* () {
        const { learner, attempt, key } = yield* startedExam

        const next = yield* expiringOnUserLock(
          StartAttemptCommand.execute(learner.userId, key.pathId),
        )

        expect(next).not.toBe(attempt.id)
        expect(yield* learner.read(attempt.id)).toMatchObject(expiredResult)
      }),
    )

    it.effect('returns a finished retry when it runs out while another retry waits', () =>
      Effect.gen(function* () {
        const { learner, attempt, key } = yield* startedExam

        yield* learner.answer(attempt.id, 1, 'B')
        yield* learner.finish(attempt.id)

        const retry = yield* learner.retry(attempt.id)

        expect(yield* expiringOnUserLock(StartRetryCommand.execute(key))).toBe(retry.id)

        const mockExamAttemptReader = yield* MockExamAttemptReader

        expect(yield* mockExamAttemptReader.unfinished(learner.userId, key.pathId)).toStrictEqual(
          Option.none(),
        )
        expect(yield* learner.read(retry.id)).toMatchObject({
          status: 'finished',
          endReason: 'time-expired',
        })
      }),
    )

    it.effect('finishes an abandoned tab when its deadline job runs', () =>
      Effect.gen(function* () {
        const exam = yield* startedExam

        yield* ExamLearner.atMinute(11)

        expect(yield* runDeadlineJob(exam)).toBe(true)
        expect(yield* runDeadlineJob(exam)).toBe(false)
        expect(yield* exam.learner.read(exam.attempt.id)).toMatchObject(expiredResult)
      }),
    )

    it.effect('finishes once when a submission, the deadline job and a read overlap', () =>
      Effect.gen(function* () {
        const exam = yield* startedExam
        const { learner, attempt, key } = exam

        yield* ExamLearner.atMinute(11)

        const [, [isFinishedByJob, read]] = yield* overlap(
          FinishAttemptCommand.execute(key),
          Effect.all([runDeadlineJob(exam), learner.read(attempt.id)], {
            concurrency: 'unbounded',
          }),
          { waiters: 2 },
        )

        const finished = read!

        const badgeXp = finished.badges.reduce((total, badge) => total + badge.xp, 0)

        expect(isFinishedByJob).toBe(false)
        expect(finished).toMatchObject(expiredResult)
        expect((yield* learner.history()).data).toMatchObject([
          { id: attempt.id, earnedXp: finished.earnedXp },
        ])
        expect((yield* learner.client.LearningXp.GetLearningXp()).total).toBe(
          finished.earnedXp + badgeXp,
        )
      }),
    )

    it.effect('starts a new exam when the unfinished one is being abandoned', () =>
      Effect.gen(function* () {
        const { learner, attempt, key } = yield* startedExam

        const [, started] = yield* overlap(AbandonAttemptCommand.execute(key), learner.start())

        expect(started.id).not.toBe(attempt.id)
        expect(started.status).toBe('in-progress')
        expect(yield* learner.read(attempt.id)).toMatchObject({ status: 'abandoned' })
      }),
    )

    it.effect.each([
      {
        read: 'details',
        find: (mockExamAttemptReader: MockExamAttemptReads, key: AttemptKey) =>
          mockExamAttemptReader.details(key),
      },
      {
        read: 'unfinished',
        find: (mockExamAttemptReader: MockExamAttemptReads, key: AttemptKey) =>
          mockExamAttemptReader.unfinished(key.userId, key.pathId),
      },
    ])('reads one state in $read of an attempt resumed during the read', ({ find }) =>
      Effect.gen(function* () {
        const { learner, attempt, key } = yield* startedExam
        const mockExamAttemptReader = yield* MockExamAttemptReader

        yield* learner.pause(attempt.id)

        const [, found] = yield* overlap(
          lockTable(mockExamAttemptPauses).pipe(Effect.andThen(ResumeAttemptCommand.execute(key))),
          find(mockExamAttemptReader, key),
        )

        expect(Option.map(found, ({ attempt: read }) => read._tag)).toStrictEqual(
          Option.some('InProgress'),
        )
      }),
    )

    it.effect('processes a persisted deadline job once the consumer runs', () =>
      Effect.gen(function* () {
        const { learner, attempt, key } = yield* startedExam
        const attemptDeadlineQueue = yield* AttemptDeadlineQueue

        yield* attemptDeadlineQueue.offer({
          ...key,
          deadline: ExamLearner.minutesIn(10),
        })
        yield* ExamLearner.atMinute(11)
        yield* Effect.forkScoped(consumeAttemptDeadlines)

        const finished = yield* learner.read(attempt.id).pipe(
          Effect.repeat({
            schedule: Schedule.spaced('50 millis'),
            until: current => current?.status === 'finished',
          }),
          Effect.timeout('10 seconds'),
        )

        expect(finished).toMatchObject(expiredResult)
      }),
    )

    it.effect('stops the clock while paused and moves the deadline by the pause', () =>
      Effect.gen(function* () {
        const exam = yield* startedExam
        const { learner, attempt, key } = exam

        yield* ExamLearner.atMinute(2)

        expect(yield* learner.pause(attempt.id)).toMatchObject({
          status: 'paused',
          deadline: ExamLearner.isoMinutesIn(10),
        })

        yield* ExamLearner.atMinute(5)

        expect(yield* learner.pause(attempt.id)).toMatchObject({
          status: 'paused',
          deadline: ExamLearner.isoMinutesIn(13),
          serverTime: ExamLearner.isoMinutesIn(5),
        })

        const resumed = yield* recordingDeadlines(ResumeAttemptCommand.execute(key))

        expect(resumed.deadlines).toEqual([{ ...key, deadline: ExamLearner.minutesIn(13) }])

        yield* ExamLearner.atMinute(7)

        expect(yield* learner.resume(attempt.id)).toMatchObject({
          status: 'in-progress',
          deadline: ExamLearner.isoMinutesIn(13),
        })
        expect((yield* learner.finish(attempt.id)).attempt.result).toMatchObject({
          pauseCount: 1,
          pauseSeconds: 180,
          activeSeconds: 240,
        })
      }),
    )

    it.effect('ignores the job of a deadline that a pause moved', () =>
      Effect.gen(function* () {
        const exam = yield* startedExam
        const { learner, attempt } = exam

        yield* ExamLearner.atMinute(2)
        yield* learner.pause(attempt.id)
        yield* ExamLearner.atMinute(11)

        expect(yield* runDeadlineJob(exam)).toBe(false)

        yield* learner.resume(attempt.id)
        yield* ExamLearner.atMinute(20)

        expect(yield* runDeadlineJob(exam)).toBe(false)
        expect(yield* runDeadlineJob(exam, 19)).toBe(true)
        expect(yield* learner.read(attempt.id)).toMatchObject({
          finishedAt: ExamLearner.isoMinutesIn(19),
          result: { activeSeconds: 600, pauseCount: 1, pauseSeconds: 540 },
        })
      }),
    )

    it.effect('leaves a pause still open out of the active time when finishing', () =>
      Effect.gen(function* () {
        const { learner, attempt } = yield* startedExam

        yield* ExamLearner.atMinute(2)
        yield* learner.pause(attempt.id)
        yield* ExamLearner.atMinute(5)

        expect((yield* learner.finish(attempt.id)).attempt).toMatchObject({
          endReason: 'submitted',
          result: { activeSeconds: 120, pauseCount: 1, pauseSeconds: 180 },
        })
        expect((yield* learner.history()).data[0]).toMatchObject({
          pauseCount: 1,
          pauseSeconds: 180,
        })
      }),
    )

    it.effect('abandons an attempt without a result and allows another', () =>
      Effect.gen(function* () {
        const { learner, attempt } = yield* startedExam

        const [abandoned, again] = yield* Effect.all(
          [learner.abandon(attempt.id), learner.abandon(attempt.id)],
          { concurrency: 'unbounded' },
        )

        expect(abandoned).toMatchObject({ status: 'abandoned', result: null, endReason: null })
        expect(again).toMatchObject({ status: 'abandoned', result: null })
        expect((yield* learner.review(attempt.id)).data).toEqual([])
        expect((yield* learner.history()).data).toEqual([])
        expect((yield* learner.preview()).unfinishedAttempt).toBeNull()

        yield* ExamLearner.atMinute(11)

        expect(yield* learner.read(attempt.id)).toMatchObject({ status: 'abandoned' })
        expect((yield* learner.start()).id).not.toBe(attempt.id)
      }),
    )

    it.effect('keeps the pause of an abandoned attempt and refuses every further write', () =>
      Effect.gen(function* () {
        const { learner, attempt } = yield* startedExam

        yield* learner.pause(attempt.id)
        yield* ExamLearner.atMinute(11)

        expect(yield* learner.abandon(attempt.id)).toMatchObject({
          status: 'abandoned',
          pauseCount: 1,
          pauseSeconds: 660,
          earnedXp: 0,
        })

        const refusals = yield* Effect.all([
          Effect.flip(learner.finish(attempt.id)),
          Effect.flip(learner.pause(attempt.id)),
          Effect.flip(learner.resume(attempt.id)),
          Effect.flip(learner.answer(attempt.id, 2, 'A')),
          Effect.flip(learner.flag(attempt.id, 2, true)),
        ])

        expect(refusals).toMatchObject(refusals.map(() => new MockExamAttemptNotInProgress()))
      }),
    )

    it.effect('refuses to pause, resume or abandon a finished attempt', () =>
      Effect.gen(function* () {
        const { learner, attempt } = yield* startedExam
        const finished = (yield* learner.finish(attempt.id)).attempt

        const refusals = yield* Effect.all([
          Effect.flip(learner.pause(attempt.id)),
          Effect.flip(learner.resume(attempt.id)),
          Effect.flip(learner.abandon(attempt.id)),
        ])

        expect(refusals).toMatchObject(refusals.map(() => new MockExamAttemptNotInProgress()))
        expect(yield* learner.read(attempt.id)).toEqual(finished)
      }),
    )

    it.effect('finds no attempt of another account and denies an account without access', () =>
      Effect.gen(function* () {
        const { exam, learner, attempt } = yield* startedExam
        const stranger = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)
        const missing = MockExamAttemptId.make('b0000000-0000-7000-8000-000000000099')

        const oralOnly = ExamLearner.onPath(
          yield* ExamLearner.onboardedLearner({ ...examConfiguration, accessScope: 'oral' }),
          exam.pathId,
        )

        const unknown = yield* Effect.all([
          Effect.flip(stranger.finish(attempt.id)),
          Effect.flip(stranger.pause(attempt.id)),
          Effect.flip(stranger.resume(attempt.id)),
          Effect.flip(stranger.abandon(attempt.id)),
          Effect.flip(learner.abandon(missing)),
        ])

        expect(unknown).toMatchObject(unknown.map(() => new MockExamAttemptNotFound()))
        expect(yield* Effect.flip(oralOnly.abandon(attempt.id))).toMatchObject(
          new PathAccessDenied(),
        )
        expect(yield* learner.read(attempt.id)).toMatchObject({ status: 'in-progress' })
      }),
    )
  })
})
