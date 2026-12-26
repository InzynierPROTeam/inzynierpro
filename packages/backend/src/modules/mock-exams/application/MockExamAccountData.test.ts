import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import { MockExamAccountData } from './MockExamAccountData.js'
import { MockExamAttemptRepository } from './ports/MockExamAttemptRepository.js'

const { userId, pathId } = AttemptFixtures.attemptKey

describe('MockExamAccountData', () => {
  it.effect('resets a path by deleting the attempts of that learner on it', () => {
    const deleted: Array<ReadonlyArray<string>> = []

    return Effect.gen(function* () {
      const mockExamAccountData = yield* MockExamAccountData

      yield* mockExamAccountData.resetPath(userId, pathId)

      expect(deleted).toEqual([[userId, pathId]])
    }).pipe(
      Effect.provide(
        MockExamAccountData.layer.pipe(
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
