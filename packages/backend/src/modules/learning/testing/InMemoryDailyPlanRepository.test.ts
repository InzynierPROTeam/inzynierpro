import { expect, layer } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Exit, Ref } from 'effect'

import { DailyPlanRepository } from '../application/ports/DailyPlanRepository.js'
import * as DailyPlanFixtures from './DailyPlanFixtures.js'
import { dailyPlanRepositoryContract } from './DailyPlanRepositoryContract.js'
import * as InMemoryDailyPlanRepository from './InMemoryDailyPlanRepository.js'

const learners = Ref.makeUnsafe(0)

const newKey = Ref.updateAndGet(learners, count => count + 1).pipe(
  Effect.map(count => ({
    ...DailyPlanFixtures.key,
    userId: UserId.make(`0190a000-0000-7000-8000-${String(count).padStart(12, '0')}`),
  })),
)

layer(InMemoryDailyPlanRepository.layer)('InMemoryDailyPlanRepository', it => {
  dailyPlanRepositoryContract(it, newKey)

  it.effect('refuses a settings version the database already holds', () =>
    Effect.gen(function* () {
      const dailyPlanRepository = yield* DailyPlanRepository
      const learner = yield* newKey

      yield* dailyPlanRepository.addSettings(learner, DailyPlanFixtures.fixedCount(2, 5))

      expect(
        Exit.hasDies(
          yield* Effect.exit(
            dailyPlanRepository.addSettings(learner, DailyPlanFixtures.fixedCount(2, 6)),
          ),
        ),
      ).toBe(true)
    }),
  )
})
