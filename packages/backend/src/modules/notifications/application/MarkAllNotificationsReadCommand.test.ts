import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Layer, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import * as MarkAllNotificationsReadCommand from './MarkAllNotificationsReadCommand.js'
import { NotificationRepository } from './ports/NotificationRepository.js'

const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')
const now = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

describe('MarkAllNotificationsReadCommand', () => {
  it.effect('marks every notification of the actor as read now', () =>
    Effect.gen(function* () {
      const marked = yield* Ref.make<ReadonlyArray<unknown>>([])

      yield* TestClock.setTime(DateTime.toEpochMillis(now))
      yield* MarkAllNotificationsReadCommand.execute(actorId).pipe(
        Effect.provide(
          Layer.mock(NotificationRepository)({
            markAllRead: (userId, readAt) =>
              Ref.update(marked, calls => [...calls, { userId, readAt }]),
          }),
        ),
      )

      expect(yield* Ref.get(marked)).toEqual([{ userId: actorId, readAt: now }])
    }),
  )
})
