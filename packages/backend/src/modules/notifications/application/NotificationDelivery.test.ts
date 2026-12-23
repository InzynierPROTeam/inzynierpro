import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Array as Arr, DateTime, Effect, Layer, Ref } from 'effect'
import { UserLockService } from '~backend/modules/identity/public.js'

import { NotificationDelivery } from './NotificationDelivery.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

const staying = UserId.make('0190a000-0000-7000-8000-000000000001')
const leaving = UserId.make('0190a000-0000-7000-8000-000000000002')

const content = { kind: badgeEarnedNotification, badgeCode: 'streak_7' } as const
const createdAt = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

const deliveredTo = Effect.fnUntraced(function* (recipientIds: ReadonlyArray<UserId>) {
  const added = yield* Ref.make<ReadonlyArray<unknown>>([])

  const delivery = NotificationDelivery.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(UserLockService)({
          lockUsersNotPendingDeletion: accounts =>
            Effect.succeed(Arr.filter(accounts, account => account !== leaving)),
        }),
        Layer.mock(NotificationRepository)({
          add: (recipients, delivered, at) =>
            Ref.update(added, calls => [...calls, { recipients, content: delivered, at }]),
        }),
      ),
    ),
  )

  yield* NotificationDelivery.use(service =>
    service.deliver(recipientIds, content, createdAt),
  ).pipe(Effect.provide(delivery))

  return yield* Ref.get(added)
})

describe('NotificationDelivery', () => {
  it.effect('notifies only the accounts that are not about to be deleted', () =>
    Effect.gen(function* () {
      expect(yield* deliveredTo([staying, leaving])).toEqual([
        { recipients: [staying], content, at: createdAt },
      ])
    }),
  )

  it.effect('writes nothing when no account is left to notify', () =>
    Effect.gen(function* () {
      expect(yield* deliveredTo([leaving])).toEqual([])
    }),
  )
})
