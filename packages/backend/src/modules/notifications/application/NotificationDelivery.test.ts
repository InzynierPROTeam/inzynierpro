import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect, Layer } from 'effect'
import { UserLockService } from '~backend/modules/identity/public.js'

import * as InMemoryNotifications from '../testing/InMemoryNotifications.js'
import { NotificationDelivery } from './NotificationDelivery.js'
import { NotificationReader } from './ports/NotificationReader.js'

const learner = UserId.make('0190a000-0000-7000-8000-000000000001')
const otherLearner = UserId.make('0190a000-0000-7000-8000-000000000002')
const leaving = UserId.make('0190a000-0000-7000-8000-000000000003')

const content = { kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') } as const
const createdAt = DateTime.makeUnsafe('2026-11-12T08:00:00.000Z')

const accounts = Layer.succeed(
  UserLockService,
  UserLockService.of({
    lockUser: () => Effect.void,
    lockUsersNotPendingDeletion: userIds => Effect.succeed(userIds.filter(id => id !== leaving)),
  }),
)

const dependencies = NotificationDelivery.layer.pipe(
  Layer.provideMerge(Layer.mergeAll(InMemoryNotifications.layer, accounts)),
)

const deliver = (recipientIds: ReadonlyArray<UserId>) =>
  NotificationDelivery.use(notificationDelivery =>
    notificationDelivery.deliver(recipientIds, content, createdAt),
  )

const notificationsOf = (userId: UserId) =>
  NotificationReader.use(notificationReader => notificationReader.findPage(userId, {})).pipe(
    Effect.map(page => page.data),
  )

describe('NotificationDelivery', () => {
  it.effect('notifies every recipient whose account is not pending deletion', () =>
    Effect.gen(function* () {
      yield* deliver([learner, leaving, otherLearner])

      expect(yield* notificationsOf(learner)).toMatchObject([{ content, createdAt }])
      expect(yield* notificationsOf(otherLearner)).toMatchObject([{ content, createdAt }])
      expect(yield* notificationsOf(leaving)).toEqual([])
    }).pipe(Effect.provide(dependencies)),
  )

  it.effect('does nothing when nobody is left to notify', () =>
    Effect.gen(function* () {
      yield* deliver([])
      yield* deliver([leaving])

      expect(yield* notificationsOf(leaving)).toEqual([])
    }).pipe(Effect.provide(dependencies)),
  )
})
