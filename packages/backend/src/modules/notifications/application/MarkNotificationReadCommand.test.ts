import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect, Option } from 'effect'
import { TestClock } from 'effect/testing'

import { NotificationNotFound } from '../domain/NotificationErrors.js'
import * as InMemoryNotifications from '../testing/InMemoryNotifications.js'
import * as MarkNotificationReadCommand from './MarkNotificationReadCommand.js'
import { NotificationReader } from './ports/NotificationReader.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

const learner = UserId.make('0190a000-0000-7000-8000-000000000001')
const otherLearner = UserId.make('0190a000-0000-7000-8000-000000000002')
const now = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')

const notified = Effect.gen(function* () {
  const notificationRepository = yield* NotificationRepository
  const notificationReader = yield* NotificationReader

  yield* TestClock.setTime(DateTime.toEpochMillis(now))
  yield* notificationRepository.add(
    [learner],
    { kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') },
    now,
  )

  const [notification] = (yield* notificationReader.findPage(learner, {})).data

  return notification!
})

describe('MarkNotificationReadCommand', () => {
  it.effect('marks the notification read now and returns what is still unread', () =>
    Effect.gen(function* () {
      const notificationReader = yield* NotificationReader
      const notification = yield* notified

      const unreadCount = yield* MarkNotificationReadCommand.execute({
        actorId: learner,
        notificationId: notification.id,
      })

      const [stored] = (yield* notificationReader.findPage(learner, {})).data

      expect(unreadCount).toBe(0)
      expect(stored?.readAt).toEqual(Option.some(now))
    }).pipe(Effect.provide(InMemoryNotifications.layer)),
  )

  it.effect('does not find the notification of another account', () =>
    Effect.gen(function* () {
      const notificationReader = yield* NotificationReader
      const notification = yield* notified

      const failure = yield* Effect.flip(
        MarkNotificationReadCommand.execute({
          actorId: otherLearner,
          notificationId: notification.id,
        }),
      )

      expect(failure).toBeInstanceOf(NotificationNotFound)
      expect(yield* notificationReader.countUnread(learner)).toBe(1)
    }).pipe(Effect.provide(InMemoryNotifications.layer)),
  )
})
