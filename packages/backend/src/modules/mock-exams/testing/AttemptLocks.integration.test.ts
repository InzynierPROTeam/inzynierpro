import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { mockExamAttempts } from '~backend/database/tables/mock-exams.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { examRuntime, publishExam } from '~backend/testing/ExamContent.js'
import { lockTableWrites, overlap, overlapInTurn } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as AbandonAttemptCommand from '../application/AbandonAttemptCommand.js'
import * as FinishAttemptAtDeadlineCommand from '../application/FinishAttemptAtDeadlineCommand.js'
import * as FinishAttemptCommand from '../application/FinishAttemptCommand.js'
import * as FinishExpiredAttemptCommand from '../application/FinishExpiredAttemptCommand.js'
import * as StartAttemptCommand from '../application/StartAttemptCommand.js'
import * as StartRetryCommand from '../application/StartRetryCommand.js'
import * as ExamLearner from './ExamLearner.js'

const holdingAccount = <A, E, R>(
  userId: Parameters<UserLocks['Service']['lockUser']>[0],
  waiting: Effect.Effect<A, E, R>,
) =>
  overlap(
    UserLocks.use(service => service.lockUser(userId)),
    waiting,
  )

const onboarded = Effect.gen(function* () {
  const exam = yield* publishExam({ sections: [{ drawn: 1 }], passThreshold: 1 })
  const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

  return { learner, pathId: exam.pathId }
})

const running = Effect.gen(function* () {
  const known = yield* onboarded
  const attempt = yield* known.learner.start()
  const key = { userId: known.learner.userId, pathId: known.pathId, attemptId: attempt.id }

  return { ...known, key }
})

integration('the locks of mock exam attempts', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('starts one attempt for two starts made at once', () =>
      Effect.gen(function* () {
        const { learner, pathId } = yield* onboarded
        const start = StartAttemptCommand.execute({ userId: learner.userId, pathId })

        const [first, second] = yield* overlap(start, start)

        expect(second.attempt.id).toBe(first.attempt.id)
      }),
    )

    it.effect('finishes an attempt after the other changes of the account', () =>
      Effect.gen(function* () {
        const { learner, key } = yield* running

        yield* holdingAccount(key.userId, FinishAttemptCommand.execute(key))

        expect((yield* learner.read(key.attemptId))?.status).toBe('finished')
      }),
    )

    it.effect('abandons an attempt after the other changes of the account', () =>
      Effect.gen(function* () {
        const { learner, key } = yield* running

        yield* holdingAccount(key.userId, AbandonAttemptCommand.execute(key))

        expect((yield* learner.read(key.attemptId))?.status).toBe('abandoned')
      }),
    )

    it.effect('finishes at the deadline after the other changes of the account', () =>
      Effect.gen(function* () {
        const { key } = yield* running

        yield* ExamLearner.atMinute(11)

        const [, isFinished] = yield* holdingAccount(
          key.userId,
          FinishAttemptAtDeadlineCommand.execute({
            ...key,
            deadline: ExamLearner.minutesIn(10),
          }),
        )

        expect(isFinished).toBe(true)
      }),
    )

    it.effect('finishes an expired attempt after the other changes of the account', () =>
      Effect.gen(function* () {
        const { learner, key, pathId } = yield* running

        yield* ExamLearner.atMinute(11)
        yield* holdingAccount(
          key.userId,
          FinishExpiredAttemptCommand.execute({ userId: key.userId, pathId }),
        )

        expect((yield* learner.history()).data).toHaveLength(1)
      }),
    )

    it.effect('starts one retry for two requested at once', () =>
      Effect.gen(function* () {
        const { learner, key } = yield* running

        yield* learner.finish(key.attemptId)

        const retry = StartRetryCommand.execute(key)

        const [, [first, second]] = yield* overlapInTurn(
          lockTableWrites(mockExamAttempts),
          retry,
          retry,
        )

        expect(second).toEqual(first)
      }),
    )
  })
})
