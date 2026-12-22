import { describe, expect, it } from '@effect/vitest'
import { NotificationNotFound } from '@inzpro/api-contracts/modules/notifications/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Cursor } from '@inzpro/domain/common/pagination'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import {
  badgeEarnedNotification,
  materialUpdateNotification,
  NotificationId,
  reportResolvedNotification,
} from '@inzpro/domain/modules/notifications/notification'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import {
  appReportSubmission,
  EditorReply,
  resolvedSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option } from 'effect'
import { HttpApiTest } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { signedInHandlers } from '~backend/testing/HandlerTest.js'

import { NotificationRepository } from '../application/ports/NotificationRepository.js'
import type { NotificationContent } from '../domain/Notification.js'
import * as InMemoryNotifications from '../testing/InMemoryNotifications.js'
import * as NotificationHandlers from './NotificationHandlers.js'

const learner = UserId.make('0190a000-0000-7000-8000-000000000001')
const materialUpdateId = MaterialUpdateId.make('0190a000-0000-7000-8000-000000000002')
const qualificationPathId = QualificationPathId.make('0190a000-0000-7000-8000-000000000003')
const reportId = AppReportId.make('0190a000-0000-7000-8000-000000000004')

const earlier = DateTime.makeUnsafe('2026-11-10T08:00:00.000Z')
const later = DateTime.makeUnsafe('2026-11-11T08:00:00.000Z')
const latest = DateTime.makeUnsafe('2026-11-12T08:00:00.000Z')

const counts = {
  updatedQuestionCount: QuestionCount.make(3),
  newQuestionCount: QuestionCount.make(1),
  withdrawnQuestionCount: QuestionCount.make(0),
}

const handlers = signedInHandlers(learner, NotificationHandlers.layer, InMemoryNotifications.layer)

const notificationClient = HttpApiTest.groups(ServerApi, ['Notifications'])

const add = (content: NotificationContent, createdAt: DateTime.Utc) =>
  NotificationRepository.use(notificationRepository =>
    notificationRepository.add([learner], content, createdAt),
  )

describe('NotificationHandlers', () => {
  it.effect('answers every kind of notification in its contract shape', () =>
    Effect.gen(function* () {
      const client = yield* notificationClient

      yield* add({ kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') }, earlier)
      yield* add(
        { kind: materialUpdateNotification, materialUpdateId, qualificationPathId, ...counts },
        later,
      )
      yield* add(
        {
          kind: reportResolvedNotification,
          submission: {
            type: appReportSubmission,
            id: reportId,
            status: resolvedSubmission,
            editorReply: Option.some(EditorReply.make('Poprawiliśmy licznik.')),
          },
        },
        latest,
      )

      const page = yield* client.Notifications.GetNotifications({ query: {} })

      expect(page).toEqual({
        data: [
          {
            kind: reportResolvedNotification,
            id: expect.any(String),
            submission: {
              type: appReportSubmission,
              id: reportId,
              status: resolvedSubmission,
              editorReply: 'Poprawiliśmy licznik.',
            },
            createdAt: '2026-11-12T08:00:00.000Z',
            readAt: null,
          },
          {
            kind: materialUpdateNotification,
            id: expect.any(String),
            materialUpdate: { id: materialUpdateId, qualificationPathId, ...counts },
            createdAt: '2026-11-11T08:00:00.000Z',
            readAt: null,
          },
          {
            kind: badgeEarnedNotification,
            id: expect.any(String),
            badge: { code: 'streak_7' },
            createdAt: '2026-11-10T08:00:00.000Z',
            readAt: null,
          },
        ],
        meta: { hasMore: false },
      })
    }).pipe(Effect.provide(handlers)),
  )

  it.effect('answers how many are still unread after marking all read', () =>
    Effect.gen(function* () {
      const client = yield* notificationClient

      yield* add({ kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') }, earlier)

      const before = yield* client.Notifications.GetUnreadNotificationCount()
      const marked = yield* client.Notifications.MarkAllNotificationsRead()

      expect([before, marked]).toEqual([{ unreadCount: 1 }, { unreadCount: 0 }])
    }).pipe(Effect.provide(handlers)),
  )

  it.effect('answers notification_not_found for a notification it does not know', () =>
    Effect.gen(function* () {
      const client = yield* notificationClient

      const failure = yield* Effect.flip(
        client.Notifications.MarkNotificationRead({
          params: { notificationId: NotificationId.make('0190a000-0000-7000-8000-000000000009') },
        }),
      )

      expect(failure).toEqual(new NotificationNotFound())
    }).pipe(Effect.provide(handlers)),
  )

  it.effect('answers invalid_request for a cursor it did not write', () =>
    Effect.gen(function* () {
      const client = yield* notificationClient

      const failure = yield* Effect.flip(
        client.Notifications.GetNotifications({ query: { cursor: Cursor.make('bm90LWpzb24') } }),
      )

      expect(failure).toEqual(new InvalidRequest({ message: 'Invalid pagination cursor.' }))
    }).pipe(Effect.provide(handlers)),
  )
})
