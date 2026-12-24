import { describe, expect, it } from '@effect/vitest'
import { timeExpiredAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Effect, Layer } from 'effect'
import { PathPermissionDenied } from '~backend/modules/preparation/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as LearnerPathFixtures from '../testing/LearnerPathFixtures.js'
import { attemptRuntime } from '../testing/SettlementStubs.js'
import * as FinishExpiredAttemptCommand from './FinishExpiredAttemptCommand.js'
import { MockExamAttemptReader } from './ports/MockExamAttemptReader.js'

const { userId, pathId } = AttemptFixtures.attemptKey

describe('FinishExpiredAttemptCommand', () => {
  it.effect('finishes the expired attempt of the path', () => {
    const journal = makeJournal()

    const unfinished = Layer.mock(MockExamAttemptReader)({
      unfinished: () => Effect.succeedSome(AttemptFixtures.summaryOf(AttemptFixtures.inProgress)),
    })

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(11)
      yield* FinishExpiredAttemptCommand.execute({ userId, pathId })

      expect(journal.entries).toContain(`finish ${timeExpiredAttempt}`)
    }).pipe(
      Effect.provide(Layer.merge(attemptRuntime(journal, AttemptFixtures.inProgress), unfinished)),
    )
  })

  it.effect('looks for no attempt of a learner without access to the path', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(FinishExpiredAttemptCommand.execute({ userId, pathId }))

      expect(failure).toEqual(new PathPermissionDenied())
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          attemptRuntime(journal, AttemptFixtures.inProgress),
          LearnerPathFixtures.unassignedPath,
          Layer.mock(MockExamAttemptReader)({}),
        ),
      ),
    )
  })
})
