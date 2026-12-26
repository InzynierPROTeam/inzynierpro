import { expect } from '@effect/vitest'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect } from 'effect'
import { AccountDeletion } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as NotificationFixtures from '../testing/NotificationFixtures.js'
import { NotificationAccountData } from './NotificationAccountData.js'
import { NotificationDelivery } from './NotificationDelivery.js'
import { NotificationReader } from './ports/NotificationReader.js'

const deliver = (recipientIds: ReadonlyArray<UserId>) =>
  NotificationDelivery.use(notificationDelivery =>
    notificationDelivery.deliver(
      recipientIds,
      { kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') },
      DateTime.makeUnsafe('2026-11-12T08:00:00.000Z'),
    ),
  )

const countUnread = (userId: UserId) =>
  NotificationReader.use(notificationReader => notificationReader.countUnread(userId))

integration('the notification delivery', shared => {
  shared.layer(onTestDatabase(NotificationFixtures.delivery))(it => {
    it.effect('rolls back with the transaction of its caller', () =>
      Effect.gen(function* () {
        const transaction = yield* Transaction
        const { userId } = yield* signedInVisitor

        const deliveredBeforeFailure = yield* transaction
          .run(
            deliver([userId]).pipe(
              Effect.andThen(countUnread(userId)),
              Effect.flatMap(count => Effect.fail(count)),
            ),
          )
          .pipe(Effect.flip)

        expect(deliveredBeforeFailure).toBe(1)
        expect(yield* countUnread(userId)).toBe(0)
      }),
    )

    it.effect('notifies every recipient whose account is not pending deletion', () =>
      Effect.gen(function* () {
        const leaving = yield* signedInVisitor
        const staying = yield* signedInVisitor
        const another = yield* signedInVisitor

        yield* leaving.client.AccountDeletion.DeleteAccount()
        yield* deliver([leaving.userId])
        yield* deliver([staying.userId, leaving.userId, another.userId])

        expect(
          yield* Effect.forEach([leaving.userId, staying.userId, another.userId], countUnread),
        ).toEqual([0, 1, 1])
      }),
    )

    it.effect('reaches the others when a recipient is removed during the delivery', () =>
      Effect.gen(function* () {
        const accountDeletion = yield* AccountDeletion
        const transaction = yield* Transaction
        const removed = yield* signedInVisitor
        const staying = yield* signedInVisitor

        yield* overlap(
          accountDeletion.deleteUser(removed.userId),
          transaction.run(deliver([removed.userId, staying.userId])),
        )

        expect(yield* countUnread(staying.userId)).toBe(1)
      }),
    )

    it.effect('forgets the notifications of one account only', () =>
      Effect.gen(function* () {
        const forgotten = yield* signedInVisitor
        const kept = yield* signedInVisitor

        yield* deliver([forgotten.userId, kept.userId])
        yield* NotificationAccountData.use(notificationAccountData =>
          notificationAccountData.forgetAccount(forgotten.userId),
        )

        expect(yield* Effect.forEach([forgotten.userId, kept.userId], countUnread)).toEqual([0, 1])
      }),
    )
  })
})
