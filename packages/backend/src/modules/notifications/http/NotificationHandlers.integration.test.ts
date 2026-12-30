import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { NotificationNotFound } from '@inzpro/api-contracts/modules/notifications/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Cursor, PageLimit } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import {
  badgeEarnedNotification,
  materialUpdateNotification,
  NotificationId,
  reportResolvedNotification,
  unreadNotificationPriority,
} from '@inzpro/domain/modules/notifications/notification'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  rejectedSubmission,
  resolvedSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option } from 'effect'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { NotificationDelivery } from '../application/NotificationDelivery.js'
import type { NotificationContent } from '../domain/Notification.js'
import * as NotificationFixtures from '../testing/NotificationFixtures.js'

const anyString: unknown = expect.any(String)

const uuid = (suffix: number) => `0190a000-0000-7000-8000-00000000000${suffix}`

const materialUpdateId = MaterialUpdateId.make(uuid(1))
const qualificationPathId = QualificationPathId.make(uuid(2))
const questionReportId = QuestionReportId.make(uuid(3))
const appReportId = AppReportId.make(uuid(4))

const counts = {
  updatedQuestionCount: QuestionCount.make(3),
  newQuestionCount: QuestionCount.make(1),
  withdrawnQuestionCount: QuestionCount.make(0),
}

const invalidCursor = new InvalidRequest({ message: 'Invalid pagination cursor.' })

const deliver = (userId: UserId, content: NotificationContent, createdAt: string) =>
  NotificationDelivery.use(notificationDelivery =>
    notificationDelivery.deliver([userId], content, DateTime.makeUnsafe(createdAt)),
  )

const deliverBadge = (userId: UserId, badgeCode: BadgeCode, earnedAt: string) =>
  deliver(userId, { kind: badgeEarnedNotification, badgeCode }, earnedAt)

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

const allPagesOf = Effect.fnUntraced(function* (
  learner: Learner,
  query: Parameters<Learner['client']['Notifications']['GetNotifications']>[0]['query'],
) {
  let page = yield* learner.client.Notifications.GetNotifications({ query })
  const listed = [...page.data]

  while (page.meta.hasMore) {
    page = yield* learner.client.Notifications.GetNotifications({
      query: { ...query, cursor: page.meta.nextCursor },
    })
    listed.push(...page.data)
  }

  return listed
})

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

    it.effect('answers every kind of notification in its contract shape', () =>
      Effect.gen(function* () {
        const learner = yield* signedInVisitor

        yield* deliver(
          learner.userId,
          { kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') },
          '2026-11-09T08:00:00.000Z',
        )
        yield* deliver(
          learner.userId,
          { kind: materialUpdateNotification, materialUpdateId, qualificationPathId, ...counts },
          '2026-11-10T08:00:00.000Z',
        )
        yield* deliver(
          learner.userId,
          {
            kind: reportResolvedNotification,
            submission: {
              type: questionReportSubmission,
              id: questionReportId,
              status: resolvedSubmission,
              editorReply: Option.some(EditorReply.make('Poprawiliśmy treść pytania.')),
            },
          },
          '2026-11-11T08:00:00.000Z',
        )
        yield* deliver(
          learner.userId,
          {
            kind: reportResolvedNotification,
            submission: {
              type: appReportSubmission,
              id: appReportId,
              status: rejectedSubmission,
              editorReply: Option.none(),
            },
          },
          '2026-11-12T08:00:00.000Z',
        )

        const unread = { id: anyString, readAt: null }

        expect(yield* listOf(learner)).toEqual([
          {
            ...unread,
            kind: reportResolvedNotification,
            submission: {
              type: appReportSubmission,
              id: appReportId,
              status: rejectedSubmission,
              editorReply: null,
            },
            createdAt: '2026-11-12T08:00:00.000Z',
          },
          {
            ...unread,
            kind: reportResolvedNotification,
            submission: {
              type: questionReportSubmission,
              id: questionReportId,
              status: resolvedSubmission,
              editorReply: 'Poprawiliśmy treść pytania.',
            },
            createdAt: '2026-11-11T08:00:00.000Z',
          },
          {
            ...unread,
            kind: materialUpdateNotification,
            materialUpdate: { id: materialUpdateId, qualificationPathId, ...counts },
            createdAt: '2026-11-10T08:00:00.000Z',
          },
          {
            ...unread,
            kind: badgeEarnedNotification,
            badge: { code: 'streak_7' },
            createdAt: '2026-11-09T08:00:00.000Z',
          },
        ])
      }),
    )

    it.effect('pages notifications of the same moment once each, by identifier', () =>
      Effect.gen(function* () {
        const learner = yield* signedInVisitor

        yield* Effect.forEach(['streak_7', 'xp_1000', 'first_written_session'] as const, code =>
          deliverBadge(learner.userId, code, '2026-11-10T08:00:00.000Z'),
        )

        const ids = (yield* allPagesOf(learner, { limit: PageLimit.make(1) })).map(({ id }) => id)

        expect(ids).toHaveLength(3)
        expect(ids).toEqual(ids.toSorted().toReversed())
      }),
    )

    it.effect('puts unread notifications ahead of newer read ones across pages when asked', () =>
      Effect.gen(function* () {
        const learner = yield* learnerWithThreeBadges
        const limit = PageLimit.make(1)
        const [newest] = yield* listOf(learner)
        const { meta } = yield* learner.client.Notifications.GetNotifications({ query: { limit } })

        yield* learner.client.Notifications.MarkNotificationRead({
          params: { notificationId: newest!.id },
        })

        const listed = yield* allPagesOf(learner, {
          priority: unreadNotificationPriority,
          limit,
        })

        expect(listed.map(({ createdAt }) => createdAt)).toEqual([
          '2026-11-11T08:00:00.000Z',
          '2026-11-10T08:00:00.000Z',
          '2026-11-12T08:00:00.000Z',
        ])

        const foreignCursor = yield* Effect.flip(
          learner.client.Notifications.GetNotifications({
            query: { priority: unreadNotificationPriority, cursor: meta.nextCursor },
          }),
        )

        expect(foreignCursor).toEqual(invalidCursor)
      }),
    )

    it.effect('keeps the first read time while marking one and then all as read', () =>
      Effect.gen(function* () {
        const businessClock = yield* BusinessClock
        const learner = yield* learnerWithThreeBadges
        const other = yield* learnerWithThreeBadges
        const [newest] = yield* listOf(learner)
        const params = { notificationId: newest!.id }

        const marked = yield* learner.client.Notifications.MarkNotificationRead({ params })

        yield* businessClock.set(DateTime.add(catalogueTestTime, { days: 1 }))

        const repeated = yield* learner.client.Notifications.MarkNotificationRead({ params })
        const all = yield* learner.client.Notifications.MarkAllNotificationsRead()
        const first = DateTime.formatIso(catalogueTestTime)
        const later = DateTime.formatIso(DateTime.add(catalogueTestTime, { days: 1 }))

        expect([marked, repeated, all]).toEqual([
          { unreadCount: 2 },
          { unreadCount: 2 },
          { unreadCount: 0 },
        ])
        expect((yield* listOf(learner)).map(({ readAt }) => readAt)).toEqual([first, later, later])
        expect(yield* unreadCountOf(other)).toBe(3)
      }),
    )

    it.effect('answers invalid_request for a cursor it did not write', () =>
      Effect.gen(function* () {
        const learner = yield* signedInVisitor

        const failure = yield* Effect.flip(
          learner.client.Notifications.GetNotifications({
            query: { cursor: Cursor.make('bm90LWpzb24') },
          }),
        )

        expect(failure).toEqual(invalidCursor)
      }),
    )

    it.effect('refuses a visitor who is not signed in on every endpoint', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        }).pipe(Effect.provide(FetchHttpClient.layer))

        const params = { notificationId: NotificationId.make(uuid(9)) }

        const refusals = yield* Effect.all([
          Effect.flip(client.Notifications.GetNotifications({ query: {} })),
          Effect.flip(client.Notifications.GetUnreadNotificationCount()),
          Effect.flip(client.Notifications.MarkNotificationRead({ params })),
          Effect.flip(client.Notifications.MarkAllNotificationsRead()),
        ])

        expect(refusals).toEqual(refusals.map(() => new Unauthenticated()))
      }),
    )
  })
})
