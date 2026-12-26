import { layer } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Ref } from 'effect'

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

const newKeysOnTwoPaths = Effect.map(
  newKey,
  key =>
    [
      key,
      { ...key, pathId: QualificationPathId.make('0190a000-0000-7000-8000-ffffffffffff') },
    ] as const,
)

layer(InMemoryDailyPlanRepository.layer)('InMemoryDailyPlanRepository', it => {
  dailyPlanRepositoryContract(it, newKey, newKeysOnTwoPaths)
})
