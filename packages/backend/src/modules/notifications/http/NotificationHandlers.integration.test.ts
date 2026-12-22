import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { NotificationNotFound } from '@inzpro/api-contracts/modules/notifications/errors'
import { PageLimit } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { NotificationDelivery } from '../application/NotificationDelivery.js'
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
  shared.layer(onTestDatabase(NotificationFixtures.delivery))(it => {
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

    it.effect('marks a notification read for its owner and for nobody else', () =>
      Effect.gen(function* () {
        const owner = yield* learnerWithThreeBadges
        const other = yield* signedInVisitor
        const [newest] = yield* listOf(owner)
        const params = { notificationId: newest!.id }

        const refused = yield* Effect.flip(
          other.client.Notifications.MarkNotificationRead({ params }),
        )

        const marked = yield* owner.client.Notifications.MarkNotificationRead({ params })

        expect(yield* listOf(other)).toEqual([])
        expect(refused).toEqual(new NotificationNotFound())
        expect(marked).toEqual({ unreadCount: 2 })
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
