import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { MockExamAttemptRepository } from '../application/ports/MockExamAttemptRepository.js'
import type { MockExamAttempt } from '../domain/MockExamAttempt.js'
import { AttemptDeadlineNotReached } from '../domain/MockExamErrors.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { settlementOperations, settlementServices } from '../testing/SettlementStubs.js'
import * as AttemptDeadlineHandler from './AttemptDeadlineHandler.js'

const delivery = AttemptDeadlineHandler.handle({
  ...AttemptFixtures.attemptKey,
  deadline: AttemptFixtures.minutesIn(10),
})

const queuedExam = () => {
  const journal = makeJournal()
  let stored: MockExamAttempt = AttemptFixtures.inProgress
  const { finish: _finish, ...settlement } = settlementOperations(journal)

  const layer = Layer.mergeAll(
    journal.transaction,
    settlementServices(journal),
    Layer.mock(MockExamAttemptRepository)({
      ...settlement,
      lock: () => Effect.sync(() => Option.some(stored)),
      finish: attempt =>
        journal.note('finish').pipe(
          Effect.map(() => {
            stored = attempt
          }),
        ),
    }),
  )

  return { journal, layer }
}

describe('AttemptDeadlineHandler', () => {
  it.effect('finishes the exam once and skips the same job delivered again', () => {
    const { journal, layer } = queuedExam()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(11)

      expect(yield* delivery).toBeUndefined()
      expect(yield* delivery).toBe(jobSkipped)
      expect(journal.entries.filter(entry => entry === 'finish')).toEqual(['finish'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('fails a job that runs before its deadline, so the queue retries it', () => {
    const { journal, layer } = queuedExam()

    return Effect.gen(function* () {
      yield* AttemptFixtures.atMinute(9)

      expect(yield* Effect.flip(delivery)).toEqual(new AttemptDeadlineNotReached())
      expect(journal.entries).not.toContain('finish')
    }).pipe(Effect.provide(layer))
  })
})
