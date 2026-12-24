import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'

import { UserLockRepository } from './ports/UserLockRepository.js'
import { UserLocks } from './UserLocks.js'

const active = UserId.make('0190a000-0000-7000-8000-000000000001')
const leaving = UserId.make('0190a000-0000-7000-8000-000000000002')

describe('UserLocks', () => {
  it.effect('answers with the accounts that could be locked', () =>
    Effect.gen(function* () {
      const userLocks = yield* UserLocks

      expect(yield* userLocks.lockUsersNotPendingDeletion([active, leaving])).toEqual([active])
    }).pipe(
      Effect.provide(
        UserLocks.layer.pipe(
          Layer.provide(
            Layer.mock(UserLockRepository)({
              lockUsersNotPendingDeletion: userIds =>
                Effect.succeed(userIds.filter(userId => userId !== leaving)),
            }),
          ),
        ),
      ),
    ),
  )
})
