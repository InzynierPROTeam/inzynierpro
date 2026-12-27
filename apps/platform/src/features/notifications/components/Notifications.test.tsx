// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
import { UnreadNotificationCount } from '@inzpro/domain/modules/notifications/notification'
import { unreadNotificationCountQueryOptions } from '@inzpro/queries/modules/notifications/queries'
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
import type React from 'react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { apiHttpClient } from '~platform/lib/api-client'
import { hydrateFromServer } from '~platform/test/hydrate-from-server'

import { MarkAllNotificationsReadButton } from './MarkAllNotificationsReadButton'
import { NotificationBell } from './NotificationBell'
import { NotificationsPanel } from './NotificationsPanel'
import { NotificationsSection } from './NotificationsSection'
import { RecentNotifications } from './RecentNotifications'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')

type StoredNotification = {
  readonly id: string
  readonly createdAt: string
  readAt: string | null
} & (
  | { readonly kind: 'badge_earned'; readonly badge: { readonly code: string } }
  | {
      readonly kind: 'material_update'
      readonly materialUpdate: {
        readonly id: string
        readonly qualificationPathId: string
        readonly updatedQuestionCount: number
        readonly newQuestionCount: number
        readonly withdrawnQuestionCount: number
      }
    }
  | {
      readonly kind: 'exam_date_change'
      readonly examDate: {
        readonly examSessionId: string
        readonly sessionName: string
        readonly qualificationPathId: string
        readonly writtenAt: string
        readonly isConfirmed: boolean
      }
    }
  | {
      readonly kind: 'report_resolved'
      readonly submission: {
        readonly type: string
        readonly id: string
        readonly status: string
        readonly editorReply: string | null
      }
    }
)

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

    const { searchParams } = new URL(request.url)
    const limit = Number(searchParams.get('limit') ?? notifications.length)

    const ordered =
      searchParams.get('priority') === 'unread'
        ? [...notifications].sort(
            (left, right) => Number(left.readAt !== null) - Number(right.readAt !== null),
          )
        : notifications

    return Response.json({ data: ordered.slice(0, limit), meta: { hasMore: false } })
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

const RecentNotificationsPanel = () => (
  <NotificationsPanel>
    <RecentNotifications />
  </NotificationsPanel>
)

const panelPage = async (component: React.FC, client = queryClient) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })

  const authenticated = createRoute({
    getParentRoute: () => app,
    id: '_authenticated',
    beforeLoad: () => ({ session: { user: { id: userId } } }),
    component,
  })

  const index = createRoute({ getParentRoute: () => authenticated, path: '/' })

  const allNotifications = createRoute({
    getParentRoute: () => authenticated,
    path: '/powiadomienia',
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([index, allNotifications])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  await router.load()

  return (
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

const renderPanel = async (component: React.FC = RecentNotificationsPanel) => {
  const page = await panelPage(component)

  await act(async () => root.render(<Toaster>{page}</Toaster>))
}

const buttonsNamed = (name: string) =>
  [...container.querySelectorAll('button')].filter(
    button => (button.getAttribute('aria-label') ?? button.textContent) === name,
  )

const linksNamed = (name: string) =>
  [...container.querySelectorAll('a')].filter(link => link.textContent === name)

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

  await vi.waitFor(() => expect(container.textContent).toContain('Nie masz jeszcze powiadomień'))
})

test('the panel offers no bulk action and links to every notification', async () => {
  notifications = [badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', null)]
  await renderPanel()

  await vi.waitFor(() => expect(container.textContent).toContain('Seria 7 dni nauki'))
  expect(markAllButton()).toBeUndefined()
  expect(linksNamed('Zobacz wszystkie powiadomienia')[0]?.getAttribute('href')).toBe(
    '/powiadomienia',
  )
})

test('the panel lists unread notifications first and fills the rest with the newest read ones', async () => {
  notifications = [
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', readTime),
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f', 'xp_1000', null),
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6e', 'streak_30', readTime),
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6d', 'xp_10000', readTime),
  ]
  await renderPanel()

  await vi.waitFor(() => expect(container.querySelectorAll('li')).toHaveLength(3))
  const titles = [...container.querySelectorAll('li')].map(item => item.textContent)
  expect(titles[0]).toContain('1000 cegiełek')
  expect(titles[1]).toContain('Seria 7 dni nauki')
  expect(titles[2]).toContain('Seria 30 dni nauki')
})

test('marking a notification read in the panel brings the next unread one in', async () => {
  notifications = ['70', '6f', '6e', '6d'].map(suffix =>
    badgeNotification(`0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b${suffix}`, 'streak_7', null),
  )
  await renderPanel()

  await vi.waitFor(() => expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(3))

  await act(async () => buttonsNamed('Oznacz jako przeczytane')[0]!.click())

  await vi.waitFor(() => expect(writes).toHaveLength(1))
  await vi.waitFor(() => expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(3))
  expect(container.querySelectorAll('li')).toHaveLength(3)
})

test.each(['toggle', 'navigation'])(
  'closing the popover by %s marks only the unread notifications shown as read',
  async dismissal => {
    notifications = ['70', '6f', '6e', '6d'].map(suffix =>
      badgeNotification(`0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b${suffix}`, 'streak_7', null),
    )
    await renderPanel(NotificationBell)

    const bell = () => buttonsNamed('Powiadomienia, nieprzeczytane: 4')[0]
    await vi.waitFor(() => expect(bell()).toBeDefined())
    await act(async () => bell()!.click())

    const unreadItems = () =>
      [...document.querySelectorAll('[aria-label="Lista powiadomień"] li')].filter(item =>
        item.textContent?.includes('(nieprzeczytane)'),
      )

    await vi.waitFor(() => expect(unreadItems()).toHaveLength(3))
    expect(writes).toEqual([])

    await act(async () => {
      if (dismissal === 'toggle') {
        bell()!.click()
      } else {
        document.querySelector<HTMLAnchorElement>('[href="/powiadomienia"]')!.click()
      }
    })

    await vi.waitFor(() => expect(buttonsNamed('Powiadomienia, nieprzeczytane: 1')).toHaveLength(1))
    expect(writes.toSorted()).toEqual([
      '/api/v1/notifications/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6e/read',
      '/api/v1/notifications/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f/read',
      '/api/v1/notifications/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70/read',
    ])
  },
)

test('the panel shows only the newest notifications', async () => {
  notifications = ['70', '6f', '6e', '6d'].map(suffix =>
    badgeNotification(`0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b${suffix}`, 'streak_7', readTime),
  )
  await renderPanel()

  await vi.waitFor(() => expect(container.querySelectorAll('li')).toHaveLength(3))
})

test('only unread notifications can be marked read, one at a time', async () => {
  notifications = [
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', null),
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f', 'xp_1000', readTime),
  ]
  await renderPanel()

  await vi.waitFor(() => expect(container.textContent).toContain('Seria 7 dni nauki'))
  expect(container.textContent).toContain('1000 cegiełek')
  expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(1)

  await act(async () => buttonsNamed('Oznacz jako przeczytane')[0]!.click())

  await vi.waitFor(() => expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(0))
  expect(writes).toEqual(['/api/v1/notifications/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70/read'])
})

test('the page can mark every notification read, and only when some are unread', async () => {
  notifications = [badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', readTime)]
  await renderPanel(NotificationsSection)

  await vi.waitFor(() => expect(container.textContent).toContain('Seria 7 dni nauki'))
  expect(markAllButton()?.disabled).toBe(true)
})

const unreadCountKey = () => unreadNotificationCountQueryOptions(apiHttpClient, userId).queryKey

test.each([0, 2])(
  'the server render of the mark-all button reads %s unread notifications and hydrates',
  async count => {
    notifications = ['70', '6f']
      .slice(0, count)
      .map(suffix =>
        badgeNotification(`0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b${suffix}`, 'streak_7', null),
      )
    const serverClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    onTestFinished(() => serverClient.clear())
    queryClient.setQueryData(unreadCountKey(), {
      unreadCount: UnreadNotificationCount.make(count),
    })

    const { host, server } = await hydrateFromServer({
      container,
      serverPage: await panelPage(MarkAllNotificationsReadButton, serverClient),
      browserPage: await panelPage(MarkAllNotificationsReadButton),
    })

    for (const rendered of [server, host]) {
      expect(rendered.querySelector('button')?.disabled).toBe(count === 0)
    }
  },
)

const answerUnreadCountWith = (respond: () => Promise<Response> | undefined) => {
  const respondToTheRest = globalThis.fetch
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const answer = new Request(input, init).url.endsWith('/unread-count') ? respond() : undefined

    return answer ?? respondToTheRest(input, init)
  })
}

test('the mark-all button is shown disabled while the unread count is being read', async () => {
  notifications = [badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', null)]
  answerUnreadCountWith(() => new Promise<Response>(() => {}))

  await renderPanel(NotificationsSection)

  await vi.waitFor(() => expect(container.textContent).toContain('Seria 7 dni nauki'))
  expect(queryClient.getQueryState(unreadCountKey())?.status).toBe('pending')
  expect(markAllButton()?.disabled).toBe(true)
})

test.each([
  {
    trigger: 'an invalidation',
    again: () => act(async () => queryClient.invalidateQueries({ queryKey: unreadCountKey() })),
  },
  {
    trigger: 'opening the page again',
    again: async () => {
      await act(async () => root.unmount())
      root = createRoot(container)
      await renderPanel(NotificationsSection)
    },
  },
])(
  'an unread count that cannot be read disables only the mark-all button until $trigger reads it',
  async ({ again }) => {
    notifications = [badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', null)]
    let isReadable = false
    answerUnreadCountWith(() =>
      isReadable ? undefined : Promise.resolve(new Response(null, { status: 500 })),
    )

    await renderPanel(NotificationsSection)

    await vi.waitFor(() => expect(container.textContent).toContain('Seria 7 dni nauki'))
    await vi.waitFor(() => {
      expect(queryClient.getQueryState(unreadCountKey())?.status).toBe('error')
      expect(queryClient.isFetching()).toBe(0)
    })
    expect(markAllButton()?.disabled).toBe(true)
    expect(container.querySelector('[role="alert"]')).toBeNull()

    isReadable = true
    await again()

    await vi.waitFor(() => expect(markAllButton()?.disabled).toBe(false))
  },
)

test('marking all read clears every unread notification at once', async () => {
  notifications = [
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', null),
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6f', 'xp_1000', null),
  ]
  await renderPanel(NotificationsSection)

  await vi.waitFor(() => expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(2))
  await vi.waitFor(() => expect(markAllButton()?.disabled).toBe(false))

  await act(async () => markAllButton()!.click())

  await vi.waitFor(() => expect(buttonsNamed('Oznacz jako przeczytane')).toHaveLength(0))
  expect(writes).toEqual(['/api/v1/notifications/read'])
})

const materialUpdateNotification = {
  kind: 'material_update' as const,
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b71',
  materialUpdate: {
    id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b72',
    qualificationPathId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b73',
    updatedQuestionCount: 12,
    newQuestionCount: 3,
    withdrawnQuestionCount: 1,
  },
  createdAt: '2026-12-03T05:00:00.000Z',
  readAt: null,
}

test('a material update notice summarises the changes on the path and offers to open them', async () => {
  notifications = [
    materialUpdateNotification,
    badgeNotification('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70', 'streak_7', readTime),
  ]
  await renderPanel()

  await vi.waitFor(() =>
    expect(container.textContent).toContain(
      'Na Twojej ścieżce: 12 zaktualizowanych pytań, 3 nowe, 1 wycofane',
    ),
  )
  expect(buttonsNamed('Zobacz zmiany')).toHaveLength(1)
})

test('a material update notice names only the kinds of change it has', async () => {
  notifications = [
    {
      ...materialUpdateNotification,
      materialUpdate: {
        ...materialUpdateNotification.materialUpdate,
        updatedQuestionCount: 0,
        newQuestionCount: 1,
        withdrawnQuestionCount: 5,
      },
    },
  ]
  await renderPanel()

  await vi.waitFor(() =>
    expect(container.textContent).toContain('Na Twojej ścieżce: 1 nowe pytanie, 5 wycofanych'),
  )
})

const reportResolvedNotification = {
  kind: 'report_resolved' as const,
  id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b74',
  submission: {
    type: 'app_report',
    id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b75',
    status: 'resolved',
    editorReply: 'Poprawiliśmy układ sesji na małych ekranach.',
  },
  createdAt: '2026-12-03T06:00:00.000Z',
  readAt: null,
}

test('a resolved report notice shows the outcome and the editor reply and links to My reports', async () => {
  notifications = [reportResolvedNotification]
  await renderPanel()

  await vi.waitFor(() => expect(container.textContent).toContain('Zgłoszenie rozwiązane'))
  expect(container.textContent).toContain('Zgłoszenie problemu lub pomysłu')
  expect(container.textContent).toContain('Odpowiedź redakcji')
  expect(container.textContent).toContain('Poprawiliśmy układ sesji na małych ekranach.')
  expect(linksNamed('Zobacz w Moich zgłoszeniach')[0]?.getAttribute('href')).toBe(
    '/profil/zgloszenia',
  )
})

test('a rejected report notice without a reply shows only the outcome', async () => {
  notifications = [
    {
      ...reportResolvedNotification,
      submission: {
        type: 'question_report',
        id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b76',
        status: 'rejected',
        editorReply: null,
      },
    },
  ]
  await renderPanel()

  await vi.waitFor(() => expect(container.textContent).toContain('Zgłoszenie odrzucone'))
  expect(container.textContent).toContain('Zgłoszenie błędu pytania')
  expect(container.textContent).not.toContain('Odpowiedź redakcji')
})

test('opening a resolved report notice marks it read', async () => {
  notifications = [reportResolvedNotification]
  await renderPanel()

  await vi.waitFor(() => expect(linksNamed('Zobacz w Moich zgłoszeniach')).toHaveLength(1))

  await act(async () => linksNamed('Zobacz w Moich zgłoszeniach')[0]!.click())

  await vi.waitFor(() =>
    expect(writes).toEqual(['/api/v1/notifications/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b74/read']),
  )
})

test.each([
  { isConfirmed: true, title: 'Potwierdzona data egzaminu pisemnego', suffix: '' },
  { isConfirmed: false, title: 'Nowa data egzaminu pisemnego', suffix: ' (niepotwierdzona)' },
])('an exam date notice reads "$title"', async ({ isConfirmed, title, suffix }) => {
  notifications = [
    {
      kind: 'exam_date_change',
      id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b77',
      examDate: {
        examSessionId: '90000000-0000-7000-8000-000000000001',
        sessionName: 'Sesja Wiosenna',
        qualificationPathId: '10000000-0000-7000-8000-000000000002',
        writtenAt: '2027-05-28T07:00:00.000Z',
        isConfirmed,
      },
      createdAt: '2026-12-03T06:00:00.000Z',
      readAt: null,
    },
  ]
  await renderPanel()

  await vi.waitFor(() => expect(container.textContent).toContain(title))
  expect(container.textContent).toContain(`Sesja Wiosenna: 28 maja 2027${suffix}`)
})
