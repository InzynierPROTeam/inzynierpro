import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { LearnerMockExamData } from './LearnerMockExamData.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

const { userId, pathId } = AttemptFixtures.attemptKey

describe('LearnerMockExamData', () => {
  it.effect('resets a path by deleting the attempts of that learner on it', () => {
    const deleted: Array<ReadonlyArray<string>> = []

    return Effect.gen(function* () {
      const learnerMockExamData = yield* LearnerMockExamData

      yield* learnerMockExamData.resetPath(userId, pathId)

      expect(deleted).toEqual([[userId, pathId]])
    }).pipe(
      Effect.provide(
        LearnerMockExamData.layer.pipe(
          Layer.provide(
            Layer.mock(MockExamAttemptRepository)({
              deletePathAttempts: (...key) => Effect.sync(() => void deleted.push(key)),
            }),
          ),
        ),
      ),
    )
  })
})
