import { NotificationNotFound } from '@inzpro/api-contracts/modules/notifications/errors'
import {
  NotificationParams,
  NotificationsQuery,
} from '@inzpro/api-contracts/modules/notifications/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '~api-client/modules/notifications.js'

const notificationId = Schema.decodeSync(NotificationParams.fields.notificationId)(
  '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a',
)

const notification = {
  kind: 'badge_earned',
  id: notificationId,
  badge: { code: 'streak_7' },
  createdAt: '2026-12-01T10:00:00.000Z',
  readAt: null,
}

test('notifications are read by cursor page with their badge and read time', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/notifications',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const url = new URL(request.url, 'http://localhost')
          expect(url.searchParams.get('cursor')).toBe('next')

          return HttpServerResponse.jsonUnsafe({ data: [notification], meta: { hasMore: false } })
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(
        await runApi(
          getNotifications({ query: Schema.decodeSync(NotificationsQuery)({ cursor: 'next' }) }),
          httpClient,
        ),
      ).toEqual({ data: [notification], meta: { hasMore: false } })
    },
  ))

test('the unread count, marking one and marking all read return the remaining unread count', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/notifications/unread-count',
        HttpServerResponse.jsonUnsafe({ unreadCount: 2 }),
      ),
      HttpRouter.route(
        'PUT',
        '/api/v1/notifications/:notificationId/read',
        HttpServerResponse.jsonUnsafe({ unreadCount: 1 }),
      ),
      HttpRouter.route(
        'PUT',
        '/api/v1/notifications/read',
        HttpServerResponse.jsonUnsafe({ unreadCount: 0 }),
      ),
    ],
    async ({ httpClient }) => {
      expect(await runApi(getUnreadNotificationCount(), httpClient)).toEqual({ unreadCount: 2 })
      expect(
        await runApi(markNotificationRead({ params: { notificationId } }), httpClient),
      ).toEqual({ unreadCount: 1 })
      expect(await runApi(markAllNotificationsRead(), httpClient)).toEqual({ unreadCount: 0 })
    },
  ))

test("marking another account's notification fails with NotificationNotFound", () =>
  withHttpServer(
    [
      HttpRouter.route(
        'PUT',
        '/api/v1/notifications/:notificationId/read',
        HttpServerResponse.jsonUnsafe(
          Schema.encodeSync(NotificationNotFound)(
            new NotificationNotFound({
              type: 'notification_not_found',
              message: 'This notification does not exist.',
            }),
          ),
          { status: 404 },
        ),
      ),
    ],
    async ({ httpClient }) => {
      await expect(
        runApi(markNotificationRead({ params: { notificationId } }), httpClient),
      ).rejects.toBeInstanceOf(NotificationNotFound)
    },
  ))
