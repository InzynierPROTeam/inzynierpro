import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { NotificationId } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect, Layer, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import * as MarkNotificationReadCommand from './MarkNotificationReadCommand.js'
import { NotificationNotFound } from './NotificationErrors.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

const input = {
  actorId: UserId.make('0190a000-0000-7000-8000-000000000001'),
  notificationId: NotificationId.make('0190a000-0000-7000-8000-000000000002'),
}

const now = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

describe('MarkNotificationReadCommand', () => {
  it.effect('marks the notification of the actor as read now', () =>
    Effect.gen(function* () {
      const marked = yield* Ref.make<ReadonlyArray<unknown>>([])

      yield* TestClock.setTime(DateTime.toEpochMillis(now))
      yield* MarkNotificationReadCommand.execute(input).pipe(
        Effect.provide(
          Layer.mock(NotificationRepository)({
            markRead: (userId, notificationId, readAt) =>
              Ref.update(marked, calls => [...calls, { userId, notificationId, readAt }]).pipe(
                Effect.as(true),
              ),
          }),
        ),
      )

      expect(yield* Ref.get(marked)).toEqual([
        { userId: input.actorId, notificationId: input.notificationId, readAt: now },
      ])
    }),
  )

  it.effect('refuses a notification the actor does not have', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(MarkNotificationReadCommand.execute(input))

      expect(failure).toEqual(new NotificationNotFound())
    }).pipe(
      Effect.provide(Layer.mock(NotificationRepository)({ markRead: () => Effect.succeed(false) })),
    ),
  )
})
