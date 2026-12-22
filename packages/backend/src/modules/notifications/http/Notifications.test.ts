import {
  NotificationsResponse,
  UnreadNotificationCountResponse,
} from '@inzpro/api-contracts/modules/notifications/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { addFixtureBadgeNotification } from '~backend/testing/legacy/NotificationsFixtures.js'
import { loginForPreparation } from '~backend/testing/legacy/Preparation.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const decodeNotifications = Schema.decodeUnknownSync(Schema.toCodecJson(NotificationsResponse))
const decodeUnread = Schema.decodeUnknownSync(Schema.toCodecJson(UnreadNotificationCountResponse))

type Learner = TestVisitor & { readonly userId: string }

const notificationsOf = async (learner: Learner, search = '') => {
  const response = await learner.jar.fetch(new URL(`/api/v1/notifications${search}`, api.baseUrl))

  expect(response.status, await response.clone().text()).toBe(200)

  return decodeNotifications(await response.json())
}

const unreadCountOf = async (learner: Learner) => {
  const response = await learner.jar.fetch(
    new URL('/api/v1/notifications/unread-count', api.baseUrl),
  )

  expect(response.status, await response.clone().text()).toBe(200)

  return decodeUnread(await response.json()).unreadCount
}

const markRead = (learner: Learner, notificationId: string) =>
  learner.jar.fetch(new URL(`/api/v1/notifications/${notificationId}/read`, api.baseUrl), {
    method: 'PUT',
  })

const markAllRead = (learner: Learner) =>
  learner.jar.fetch(new URL('/api/v1/notifications/read', api.baseUrl), { method: 'PUT' })

const learnerWithBadgeNotifications = async () => {
  const learner = await loginForPreparation(api)
  const userId = Schema.decodeSync(UserId)(learner.userId)

  await addFixtureBadgeNotification(userId, 'first_written_session', '2026-11-10T08:00:00.000Z')
  await addFixtureBadgeNotification(userId, 'streak_7', '2026-11-12T08:00:00.000Z')
  await addFixtureBadgeNotification(userId, 'xp_1000', '2026-11-11T08:00:00.000Z')

  return learner
}

describe('notification centre', () => {
  test('a new account has no notifications and nothing unread', async () => {
    const learner = await loginForPreparation(api)

    expect(await notificationsOf(learner)).toEqual({ data: [], meta: { hasMore: false } })
    expect(await unreadCountOf(learner)).toBe(0)
  })

  test('notifications are listed newest first in cursor pages and counted while unread', async () => {
    const learner = await learnerWithBadgeNotifications()

    const first = await notificationsOf(learner, '?limit=2')

    expect(first.data).toEqual([
      {
        kind: 'badge_earned',
        id: expect.any(String),
        badge: { code: 'streak_7' },
        createdAt: '2026-11-12T08:00:00.000Z',
        readAt: null,
      },
      {
        kind: 'badge_earned',
        id: expect.any(String),
        badge: { code: 'xp_1000' },
        createdAt: '2026-11-11T08:00:00.000Z',
        readAt: null,
      },
    ])
    expect(first.meta.hasMore).toBe(true)

    const second = await notificationsOf(learner, `?limit=2&cursor=${first.meta.nextCursor}`)

    expect(
      second.data.flatMap(notification =>
        notification.kind === 'badge_earned' ? [notification.badge.code] : [],
      ),
    ).toEqual(['first_written_session'])
    expect(second.meta.hasMore).toBe(false)
    expect(await unreadCountOf(learner)).toBe(3)
  })

  test('unread notifications can be prioritised ahead of newer read ones across pages', async () => {
    const learner = await learnerWithBadgeNotifications()
    const [newest] = (await notificationsOf(learner)).data

    await markRead(learner, newest!.id)

    const first = await notificationsOf(learner, '?priority=unread&limit=2')

    expect(first.data.map(({ readAt }) => readAt === null)).toEqual([true, true])
    expect(first.data.map(({ id }) => id)).not.toContain(newest!.id)
    expect(first.meta.hasMore).toBe(true)

    const second = await notificationsOf(
      learner,
      `?priority=unread&limit=2&cursor=${first.meta.nextCursor}`,
    )

    expect(second.data.map(({ id }) => id)).toEqual([newest!.id])
    expect(second.meta.hasMore).toBe(false)
  })

  test('marking a notification read lowers the unread count and keeps the first read time', async () => {
    const learner = await learnerWithBadgeNotifications()
    const [newest] = (await notificationsOf(learner)).data

    const marked = await markRead(learner, newest!.id)

    expect(marked.status, await marked.clone().text()).toBe(200)
    expect(decodeUnread(await marked.json())).toEqual({ unreadCount: 2 })

    const [read] = (await notificationsOf(learner)).data

    expect(read).toMatchObject({ id: newest!.id, readAt: expect.any(String) })

    const repeated = await markRead(learner, newest!.id)

    expect(decodeUnread(await repeated.json())).toEqual({ unreadCount: 2 })
    expect((await notificationsOf(learner)).data[0]).toEqual(read)
  })

  test('marking all read leaves nothing unread', async () => {
    const learner = await learnerWithBadgeNotifications()

    const response = await markAllRead(learner)

    expect(response.status, await response.clone().text()).toBe(200)
    expect(decodeUnread(await response.json())).toEqual({ unreadCount: 0 })
    expect(await unreadCountOf(learner)).toBe(0)
    expect((await notificationsOf(learner)).data.every(({ readAt }) => readAt !== null)).toBe(true)
  })

  test("a learner never sees, counts or marks another learner's notifications", async () => {
    const owner = await learnerWithBadgeNotifications()
    const other = await loginForPreparation(api)
    const [notification] = (await notificationsOf(owner)).data

    expect((await notificationsOf(other)).data).toEqual([])
    expect(await unreadCountOf(other)).toBe(0)

    const refused = await markRead(other, notification!.id)

    expect(refused.status).toBe(404)
    expect(await refused.json()).toMatchObject({ type: 'notification_not_found' })

    await markAllRead(other)

    expect(await unreadCountOf(owner)).toBe(3)
  })

  test('signed-out visitors cannot read notifications', async () => {
    const response = await api.visitor().jar.fetch(new URL('/api/v1/notifications', api.baseUrl))

    expect(response.status).toBe(401)
  })
})
