// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Toaster } from '@inzpro/ui/components/toast'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { NotificationsPanel } from './NotificationsPanel'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')

type StoredNotification = {
  readonly kind: 'badge_earned'
  readonly id: string
  readonly badge: { readonly code: string }
  readonly createdAt: string
  readAt: string | null
}

const readTime = '2026-12-03T10:00:00.000Z'

let notifications: Array<StoredNotification>
let writes: Array<string>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

const unreadCount = () => notifications.filter(({ readAt }) => readAt === null).length

beforeEach(() => {
  writes = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const { pathname } = new URL(request.url)

    if (request.method === 'PUT') {
      writes.push(pathname)
      notifications
        .filter(({ id }) => pathname === '/api/v1/notifications/read' || pathname.includes(id))
        .forEach(notification => {
          notification.readAt ??= readTime
        })

      return Response.json({ unreadCount: unreadCount() })
    }

    if (pathname === '/api/v1/notifications/unread-count') {
      return Response.json({ unreadCount: unreadCount() })
    }

    return Response.json({ data: notifications, meta: { hasMore: false } })
  })
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
})

afterEach(async () => {
  await act(async () => root.unmount())
  queryClient.clear()
  container.remove()
  vi.unstubAllGlobals()
})

const renderPanel = async () => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })

  const authenticated = createRoute({
    getParentRoute: () => app,
    id: '_authenticated',
    beforeLoad: () => ({ session: { user: { id: userId } } }),
    component: NotificationsPanel,
  })

  const index = createRoute({ getParentRoute: () => authenticated, path: '/' })

  const router = createRouter({
    routeTree: rootRoute.addChildren([app.addChildren([authenticated.addChildren([index])])]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  await router.load()
  await act(async () =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Toaster>
          <RouterProvider router={router} />
        </Toaster>
      </QueryClientProvider>,
    ),
  )
}

const buttonsNamed = (name: string) =>
  [...container.querySelectorAll('button')].filter(
    button => (button.getAttribute('aria-label') ?? button.textContent) === name,
  )

const markAllButton = () => buttonsNamed('Oznacz wszystkie jako przeczytane')[0]

const badgeNotification = (id: string, code: string, readAt: string | null) => ({
  kind: 'badge_earned' as const,
  id,
  badge: { code },
  createdAt: '2026-12-02T10:00:00.000Z',
  readAt,
})

test('a learner with no notifications is told so and has nothing to mark', async () => {
  notifications = []
  await renderPanel()

  await vi.waitFor(() => expect(container.textContent).toContain('Nie masz jeszcze powiadomień.'))
  expect(markAllButton()?.disabled).toBe(true)
})

test('only unread notifications can be marked read, one at a time', async () => {
  notifications = [
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', null),
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f', 'xp_1000', readTime),
  ]
  await renderPanel()

  await vi.waitFor(() => expect(container.textContent).toContain('Seria 7 dni nauki'))
  expect(container.textContent).toContain('1000 punktów za naukę')
  expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(1)

  await act(async () => buttonsNamed('Oznacz jako przeczytane')[0]!.click())

  await vi.waitFor(() => expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(0))
  expect(writes).toEqual(['/api/v1/notifications/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70/read'])
  await vi.waitFor(() => expect(markAllButton()?.disabled).toBe(true))
})

test('marking all read clears every unread notification at once', async () => {
  notifications = [
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', null),
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f', 'xp_1000', null),
  ]
  await renderPanel()

  await vi.waitFor(() => expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(2))
  await vi.waitFor(() => expect(markAllButton()?.disabled).toBe(false))

  await act(async () => markAllButton()!.click())

  await vi.waitFor(() => expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(0))
  expect(writes).toEqual(['/api/v1/notifications/read'])
})
