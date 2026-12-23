import { expect } from '@effect/vitest'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import {
  badgeEarnedNotification,
  NotificationId,
} from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { NotificationReader } from '../../application/ports/NotificationReader.js'
import { NotificationRepository } from '../../application/ports/NotificationRepository.js'
import type { NotificationContent } from '../../domain/Notification.js'
import * as Notifications from '../../layers.js'

const firstReading = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const secondReading = DateTime.makeUnsafe('2026-11-14T08:00:00.000Z')

const newAccount = signedInVisitor.pipe(Effect.map(visitor => visitor.userId))

const streakBadge: NotificationContent = {
  kind: badgeEarnedNotification,
  badgeCode: BadgeCode.make('streak_7'),
}

const unknownNotificationId = NotificationId.make('0190a000-0000-7000-8000-000000000999')

const stored = (userId: UserId) =>
  NotificationReader.use(reader => reader.findPage(userId, {})).pipe(Effect.map(page => page.data))

integration('the SQL notification adapters', shared => {
  shared.layer(onTestDatabase(Notifications.adapters))(it => {
    it.effect('adds one notification for each recipient', () =>
      Effect.gen(function* () {
        const notificationRepository = yield* NotificationRepository
        const recipients = [yield* newAccount, yield* newAccount] as const

        yield* notificationRepository.add(recipients, streakBadge, firstReading)

        expect(yield* Effect.forEach(recipients, stored)).toMatchObject(
          recipients.map(() => [{ content: streakBadge, createdAt: firstReading }]),
        )
      }),
    )

    it.effect('marks nothing of another account or that does not exist', () =>
      Effect.gen(function* () {
        const notificationRepository = yield* NotificationRepository
        const owner = yield* newAccount
        const stranger = yield* newAccount

        yield* notificationRepository.add([owner], streakBadge, firstReading)

        const [notification] = yield* stored(owner)

        expect(
          yield* notificationRepository.markRead(stranger, notification!.id, secondReading),
        ).toBe(false)
        expect(
          yield* notificationRepository.markRead(owner, unknownNotificationId, secondReading),
        ).toBe(false)
        expect((yield* stored(owner))[0]?.readAt).toEqual(Option.none())
      }),
    )

    it.effect('marks every unread notification of one account and keeps earlier readings', () =>
      Effect.gen(function* () {
        const notificationRepository = yield* NotificationRepository
        const owner = yield* newAccount
        const stranger = yield* newAccount

        yield* notificationRepository.add([owner, stranger], streakBadge, firstReading)
        yield* notificationRepository.markAllRead(owner, firstReading)
        yield* notificationRepository.add([owner], streakBadge, secondReading)
        yield* notificationRepository.markAllRead(owner, secondReading)

        expect((yield* stored(owner)).map(({ readAt }) => readAt)).toEqual([
          Option.some(secondReading),
          Option.some(firstReading),
        ])
        expect((yield* stored(stranger))[0]?.readAt).toEqual(Option.none())
      }),
    )

    it.effect('deletes the notifications of one account only', () =>
      Effect.gen(function* () {
        const notificationRepository = yield* NotificationRepository
        const forgotten = yield* newAccount
        const kept = yield* newAccount

        yield* notificationRepository.add([forgotten, kept], streakBadge, firstReading)
        yield* notificationRepository.deleteByRecipient(forgotten)

        expect(yield* stored(forgotten)).toEqual([])
        expect(yield* stored(kept)).toHaveLength(1)
      }),
    )

    it.effect('keeps the first read time when a second mark waits for the first', () =>
      Effect.gen(function* () {
        const notificationRepository = yield* NotificationRepository
        const notificationReader = yield* NotificationReader
        const userId = yield* newAccount

        yield* notificationRepository.add(
          [userId],
          { kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') },
          firstReading,
        )

        const [notification] = (yield* notificationReader.findPage(userId, {})).data

        const marks = yield* overlap(
          notificationRepository.markRead(userId, notification!.id, firstReading),
          notificationRepository.markRead(userId, notification!.id, secondReading),
        )

        const [stored] = (yield* notificationReader.findPage(userId, {})).data

        expect(marks).toEqual([true, true])
        expect(stored?.readAt).toEqual(Option.some(firstReading))
      }),
    )

    it.effect('counts a notification that was read while another mark was waiting', () =>
      Effect.gen(function* () {
        const notificationRepository = yield* NotificationRepository
        const notificationReader = yield* NotificationReader
        const { userId, client } = yield* signedInVisitor

        for (const code of ['streak_7', 'xp_1000'] as const) {
          yield* notificationRepository.add(
            [userId],
            { kind: badgeEarnedNotification, badgeCode: BadgeCode.make(code) },
            firstReading,
          )
        }

        const [contested, other] = (yield* notificationReader.findPage(userId, {})).data

        const [, marked] = yield* overlap(
          Effect.forEach([contested!, other!], notification =>
            notificationRepository.markRead(userId, notification.id, firstReading),
          ),
          client.Notifications.MarkNotificationRead({ params: { notificationId: contested!.id } }),
        )

        expect(marked).toEqual({ unreadCount: 0 })
      }),
    )
  })
})
