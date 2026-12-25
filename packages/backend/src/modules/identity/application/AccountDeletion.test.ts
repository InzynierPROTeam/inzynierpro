import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Layer, Option, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import { AccountDeletion } from './AccountDeletion.js'
import { AccountDeletionReader } from './ports/AccountDeletionReader.js'
import { AccountDeletionRepository } from './ports/AccountDeletionRepository.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')
const now = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

describe('AccountDeletion', () => {
  it.effect('records the request at the current time', () =>
    Effect.gen(function* () {
      const requests = yield* Ref.make<ReadonlyArray<unknown>>([])

      yield* TestClock.setTime(DateTime.toEpochMillis(now))

      yield* AccountDeletion.use(accountDeletion => accountDeletion.request(userId)).pipe(
        Effect.provide(
          AccountDeletion.layer.pipe(
            Layer.provide([
              Layer.mock(AccountDeletionReader)({}),
              Layer.mock(AccountDeletionRepository)({
                requestDeletion: (accountId, requestedAt) =>
                  Ref.update(requests, calls => [...calls, { accountId, requestedAt }]),
              }),
            ]),
          ),
        ),
      )

      expect(yield* Ref.get(requests)).toEqual([{ accountId: userId, requestedAt: now }])
    }),
  )

  it.effect.each([true, false])('tells a cleanup whether the account is pending: %s', pending =>
    Effect.gen(function* () {
      const accountDeletion = yield* AccountDeletion

      expect(yield* accountDeletion.lockPending(userId)).toBe(pending)
    }).pipe(
      Effect.provide(
        AccountDeletion.layer.pipe(
          Layer.provide([
            Layer.mock(AccountDeletionReader)({}),
            Layer.mock(AccountDeletionRepository)({
              lockAccountPendingDeletion: () => Effect.succeed(pending),
            }),
          ]),
        ),
      ),
    ),
  )

  it.effect('passes on which accounts are still pending', () =>
    Effect.gen(function* () {
      const accountDeletion = yield* AccountDeletion
      const pending = { requestedBefore: now, after: Option.none(), limit: 1 }

      expect(yield* accountDeletion.findPending(pending)).toEqual([userId])
    }).pipe(
      Effect.provide(
        AccountDeletion.layer.pipe(
          Layer.provide([
            Layer.mock(AccountDeletionReader)({
              findPending: () => Effect.succeed([userId]),
            }),
            Layer.mock(AccountDeletionRepository)({}),
          ]),
        ),
      ),
    ),
  )
})
