import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Ref } from 'effect'

import { NotificationAccountData } from './NotificationAccountData.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')

describe('NotificationAccountData', () => {
  it.effect('forgets the notifications of the account', () =>
    Effect.gen(function* () {
      const forgotten = yield* Ref.make<ReadonlyArray<UserId>>([])

      const accountData = NotificationAccountData.layer.pipe(
        Layer.provide(
          Layer.mock(NotificationRepository)({
            deleteByRecipient: recipient =>
              Ref.update(forgotten, accounts => [...accounts, recipient]),
          }),
        ),
      )

      yield* NotificationAccountData.use(data => data.forgetAccount(userId)).pipe(
        Effect.provide(accountData),
      )

      expect(yield* Ref.get(forgotten)).toEqual([userId])
    }),
  )
})
