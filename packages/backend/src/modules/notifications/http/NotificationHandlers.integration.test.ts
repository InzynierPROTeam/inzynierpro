import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { NotificationNotFound } from '@inzpro/api-contracts/modules/notifications/errors'
import type { NotificationsQuery } from '@inzpro/api-contracts/modules/notifications/requests'
import { PageLimit } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import {
  badgeEarnedNotification,
  unreadNotificationPriority,
} from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { NotificationDelivery } from '../application/NotificationDelivery.js'
import { NotificationReader } from '../application/ports/NotificationReader.js'
import * as NotificationFixtures from '../testing/NotificationFixtures.js'

const deliverBadge = (userId: UserId, badgeCode: BadgeCode, earnedAt: string) =>
  NotificationDelivery.use(notificationDelivery =>
    notificationDelivery.deliver(
      [userId],
      { kind: badgeEarnedNotification, badgeCode },
      DateTime.makeUnsafe(earnedAt),
    ),
  )

const learnerWithThreeBadges = Effect.gen(function* () {
  const learner = yield* signedInVisitor

  yield* deliverBadge(learner.userId, 'first_written_session', '2026-11-10T08:00:00.000Z')
  yield* deliverBadge(learner.userId, 'streak_7', '2026-11-12T08:00:00.000Z')
  yield* deliverBadge(learner.userId, 'xp_1000', '2026-11-11T08:00:00.000Z')

  return learner
})

type Learner = Effect.Success<typeof signedInVisitor>

const listOf = (learner: Learner) =>
  learner.client.Notifications.GetNotifications({ query: {} }).pipe(Effect.map(page => page.data))

const unreadCountOf = (learner: Learner) =>
  learner.client.Notifications.GetUnreadNotificationCount().pipe(
    Effect.map(response => response.unreadCount),
  )

integration('the notification centre', shared => {
  shared.layer(NotificationFixtures.onTestDatabase)(it => {
    it.effect('is empty for a new account', () =>
      Effect.gen(function* () {
        const learner = yield* signedInVisitor

        const page = yield* learner.client.Notifications.GetNotifications({ query: {} })

        expect(page).toEqual({ data: [], meta: { hasMore: false } })
        expect(yield* unreadCountOf(learner)).toBe(0)
      }),
    )

    it.effect('lists newest first in cursor pages and counts what is unread', () =>
      Effect.gen(function* () {
        const learner = yield* learnerWithThreeBadges
        const limit = PageLimit.make(2)

        const first = yield* learner.client.Notifications.GetNotifications({ query: { limit } })

        const second = yield* learner.client.Notifications.GetNotifications({
          query: { limit, cursor: first.meta.nextCursor },
        })

        expect(first.data.map(({ createdAt }) => createdAt)).toEqual([
          '2026-11-12T08:00:00.000Z',
          '2026-11-11T08:00:00.000Z',
        ])
        expect(second.data.map(({ createdAt }) => createdAt)).toEqual(['2026-11-10T08:00:00.000Z'])
        expect([first.meta.hasMore, second.meta.hasMore]).toEqual([true, false])
        expect(yield* unreadCountOf(learner)).toBe(3)
      }),
    )

    it.effect('puts unread notifications ahead of newer read ones when asked', () =>
      Effect.gen(function* () {
        const learner = yield* learnerWithThreeBadges
        const [newest] = yield* listOf(learner)

        const query = {
          priority: unreadNotificationPriority,
          limit: PageLimit.make(2),
        } satisfies NotificationsQuery

        yield* learner.client.Notifications.MarkNotificationRead({
          params: { notificationId: newest!.id },
        })

        const first = yield* learner.client.Notifications.GetNotifications({ query })

        const second = yield* learner.client.Notifications.GetNotifications({
          query: { ...query, cursor: first.meta.nextCursor },
        })

        expect(first.data.map(({ readAt }) => readAt)).toEqual([null, null])
        expect(second.data.map(({ id }) => id)).toEqual([newest!.id])
        expect(second.meta.hasMore).toBe(false)
      }),
    )

    it.effect('keeps the first read time of a notification marked read twice', () =>
      Effect.gen(function* () {
        const businessClock = yield* BusinessClock
        const learner = yield* learnerWithThreeBadges
        const [newest] = yield* listOf(learner)
        const params = { notificationId: newest!.id }

        const marked = yield* learner.client.Notifications.MarkNotificationRead({ params })
        const [read] = yield* listOf(learner)

        yield* businessClock.set(DateTime.makeUnsafe('2026-11-14T12:00:00.000Z'))

        const repeated = yield* learner.client.Notifications.MarkNotificationRead({ params })

        expect([marked, repeated]).toEqual([{ unreadCount: 2 }, { unreadCount: 2 }])
        expect(read?.readAt).toBe('2026-11-13T12:00:00.000Z')
        expect((yield* listOf(learner))[0]).toEqual(read)
      }),
    )

    it.effect('leaves nothing unread after marking all read', () =>
      Effect.gen(function* () {
        const learner = yield* learnerWithThreeBadges

        const marked = yield* learner.client.Notifications.MarkAllNotificationsRead()

        expect(marked).toEqual({ unreadCount: 0 })
        expect(yield* unreadCountOf(learner)).toBe(0)
        expect((yield* listOf(learner)).map(({ readAt }) => readAt)).toEqual([
          '2026-11-13T12:00:00.000Z',
          '2026-11-13T12:00:00.000Z',
          '2026-11-13T12:00:00.000Z',
        ])
      }),
    )

    it.effect("never lets a learner see, count or mark another learner's notifications", () =>
      Effect.gen(function* () {
        const owner = yield* learnerWithThreeBadges
        const other = yield* signedInVisitor
        const [notification] = yield* listOf(owner)

        expect(yield* listOf(other)).toEqual([])
        expect(yield* unreadCountOf(other)).toBe(0)

        const refused = yield* Effect.flip(
          other.client.Notifications.MarkNotificationRead({
            params: { notificationId: notification!.id },
          }),
        )

        yield* other.client.Notifications.MarkAllNotificationsRead()

        expect(refused).toEqual(new NotificationNotFound())
        expect(yield* unreadCountOf(owner)).toBe(3)
      }),
    )

    it.effect('creates nothing for an account pending deletion', () =>
      Effect.gen(function* () {
        const notificationDelivery = yield* NotificationDelivery
        const notificationReader = yield* NotificationReader
        const leaving = yield* signedInVisitor
        const staying = yield* signedInVisitor

        yield* leaving.client.AccountDeletion.DeleteAccount()
        yield* notificationDelivery.deliver(
          [leaving.userId, staying.userId],
          { kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') },
          yield* DateTime.now,
        )

        expect(
          yield* Effect.forEach([leaving.userId, staying.userId], userId =>
            notificationReader.countUnread(userId),
          ),
        ).toEqual([0, 1])
      }),
    )

    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        }).pipe(Effect.provide(FetchHttpClient.layer))

        const refused = yield* Effect.flip(client.Notifications.GetNotifications({ query: {} }))

        expect(refused).toEqual(new Unauthenticated())
      }),
    )
  })
})
