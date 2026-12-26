import { expect } from '@effect/vitest'
import { Cursor, PageLimit } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import {
  badgeEarnedNotification,
  materialUpdateNotification,
  reportResolvedNotification,
  unreadNotificationPriority,
} from '@inzpro/domain/modules/notifications/notification'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import {
  appReportSubmission,
  rejectedSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option } from 'effect'
import { InvalidCursor } from '~backend/runtime/database/CursorPagination.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import {
  type NotificationPageRequest,
  NotificationReader,
} from '../../application/ports/NotificationReader.js'
import { NotificationRepository } from '../../application/ports/NotificationRepository.js'
import type { NotificationContent } from '../../domain/Notification.js'
import * as Notifications from '../../layers.js'

const newAccount = signedInVisitor.pipe(Effect.map(visitor => visitor.userId))

const onDay = (day: number) => DateTime.makeUnsafe(`2026-11-${10 + day}T08:00:00.000Z`)

const badge = (code: 'streak_7' | 'xp_1000'): NotificationContent => ({
  kind: badgeEarnedNotification,
  badgeCode: BadgeCode.make(code),
})

const uuid = (suffix: number) => `0190a000-0000-7000-8000-00000000000${suffix}`

const everyKind: ReadonlyArray<NotificationContent> = [
  badge('streak_7'),
  {
    kind: materialUpdateNotification,
    materialUpdateId: MaterialUpdateId.make(uuid(1)),
    qualificationPathId: QualificationPathId.make(uuid(2)),
    updatedQuestionCount: QuestionCount.make(3),
    newQuestionCount: QuestionCount.make(1),
    withdrawnQuestionCount: QuestionCount.make(0),
  },
  {
    kind: reportResolvedNotification,
    submission: {
      type: appReportSubmission,
      id: AppReportId.make(uuid(3)),
      status: rejectedSubmission,
      editorReply: Option.none(),
    },
  },
]

const add = (userId: UserId, content: NotificationContent, day: number) =>
  NotificationRepository.use(repository => repository.add([userId], content, onDay(day)))

const pageOf = (userId: UserId, request: NotificationPageRequest = {}) =>
  NotificationReader.use(reader => reader.findPage(userId, request))

const createdDays = (page: Effect.Success<ReturnType<typeof pageOf>>) =>
  page.data.map(notification => notification.createdAt)

const learnerWithThreeNotifications = Effect.gen(function* () {
  const notificationRepository = yield* NotificationRepository
  const userId = yield* newAccount

  yield* Effect.forEach([1, 3, 2], day => add(userId, badge('streak_7'), day))

  const newest = (yield* pageOf(userId)).data[0]!

  yield* notificationRepository.markRead(userId, newest.id, onDay(4))

  return userId
})

integration('SqlNotificationReader', shared => {
  shared.layer(onTestDatabase(Notifications.adapters))(it => {
    it.effect('reads back the content of every kind of notification', () =>
      Effect.gen(function* () {
        const userId = yield* newAccount

        yield* Effect.forEach(everyKind, (content, index) => add(userId, content, index))

        const page = yield* pageOf(userId)

        expect(page.data.map(({ content, readAt }) => ({ content, readAt }))).toEqual(
          everyKind.toReversed().map(content => ({ content, readAt: Option.none() })),
        )
        expect(page.meta.hasMore).toBe(false)
      }),
    )

    it.effect('pages through the notifications, the newest first', () =>
      Effect.gen(function* () {
        const userId = yield* learnerWithThreeNotifications
        const limit = PageLimit.make(2)

        const first = yield* pageOf(userId, { limit })
        const rest = yield* pageOf(userId, { limit, cursor: first.meta.nextCursor })

        expect(createdDays(first)).toEqual([onDay(3), onDay(2)])
        expect(createdDays(rest)).toEqual([onDay(1)])
        expect(rest.meta.hasMore).toBe(false)
      }),
    )

    it.effect('puts the unread ones first when asked, across pages', () =>
      Effect.gen(function* () {
        const userId = yield* learnerWithThreeNotifications

        const request: NotificationPageRequest = {
          priority: unreadNotificationPriority,
          limit: PageLimit.make(1),
        }

        const first = yield* pageOf(userId, request)
        const second = yield* pageOf(userId, { ...request, cursor: first.meta.nextCursor })
        const third = yield* pageOf(userId, { ...request, cursor: second.meta.nextCursor })

        expect([first, second, third].flatMap(createdDays)).toEqual([onDay(2), onDay(1), onDay(3)])
      }),
    )

    it.effect('counts and shows only the notifications of the recipient', () =>
      Effect.gen(function* () {
        const notificationReader = yield* NotificationReader
        const userId = yield* learnerWithThreeNotifications
        const bystander = yield* newAccount

        expect(yield* notificationReader.countUnread(userId)).toBe(2)
        expect(yield* notificationReader.countUnread(bystander)).toBe(0)
        expect((yield* pageOf(bystander)).data).toEqual([])
      }),
    )

    it.effect('refuses a cursor it did not issue', () =>
      Effect.gen(function* () {
        const userId = yield* newAccount

        const failure = yield* Effect.flip(pageOf(userId, { cursor: Cursor.make('bm90LWpzb24') }))

        expect(failure).toEqual(new InvalidCursor())
      }),
    )
  })
})
