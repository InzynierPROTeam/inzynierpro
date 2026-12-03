import { UserId } from '@inzpro/domain/modules/identity/user'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { notificationKeys } from '~queries/modules/notifications/keys.js'
import {
  notificationsInfiniteQueryOptions,
  unreadNotificationCountQueryOptions,
} from '~queries/modules/notifications/queries.js'
import { withQueryClient } from '~queries/test/query-client.js'

const userId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a')
const otherUserId = UserId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6b')

const notification = (id: string, createdAt: string) => ({
  kind: 'badge_earned',
  id,
  badge: { code: 'first_finished_session' },
  createdAt,
  readAt: null,
})

const newest = notification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', '2026-12-02T10:00:00.000Z')
const older = notification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f', '2026-12-01T10:00:00.000Z')

test('notifications page by cursor and, with the unread count, refresh through the account group', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/notifications',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const cursor = new URL(request.url, 'http://localhost').searchParams.get('cursor')

          return HttpServerResponse.jsonUnsafe(
            cursor === null
              ? { data: [newest], meta: { hasMore: true, nextCursor: 'next' } }
              : { data: [older], meta: { hasMore: false } },
          )
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/notifications/unread-count',
        HttpServerResponse.jsonUnsafe({ unreadCount: 2 }),
      ),
    ],
    ({ httpClient }) =>
      withQueryClient(async client => {
        const list = notificationsInfiniteQueryOptions(httpClient, userId, { query: {} })
        const unread = unreadNotificationCountQueryOptions(httpClient, userId)
        const otherUnread = unreadNotificationCountQueryOptions(httpClient, otherUserId)

        await client.infiniteQuery({ ...list, pages: 2 })
        expect(client.getQueryData(list.queryKey)?.pages.map(page => page.data)).toEqual([
          [newest],
          [older],
        ])
        expect(await client.query(unread)).toEqual({ unreadCount: 2 })
        await client.query(otherUnread)

        await client.invalidateQueries({ queryKey: notificationKeys.account(userId) })

        expect(client.getQueryState(list.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(unread.queryKey)?.isInvalidated).toBe(true)
        expect(client.getQueryState(otherUnread.queryKey)?.isInvalidated).toBe(false)
      }),
  ))
