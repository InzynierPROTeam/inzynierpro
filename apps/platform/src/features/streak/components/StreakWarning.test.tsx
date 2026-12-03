// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
import { streakKeys } from '@inzpro/queries/modules/streak/keys'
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

import { StreakWarning } from './StreakWarning'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')

type StoredStreak = {
  currentStreak: number
  todayAnswerCount: number
  dailyAnswerThreshold: number
  todayQualifies: boolean
}

let streak: StoredStreak
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  streak = { currentStreak: 5, todayAnswerCount: 1, dailyAnswerThreshold: 3, todayQualifies: false }
  vi.stubGlobal('fetch', async () =>
    Response.json({
      ...streak,
      longestStreak: 9,
      bridgeCount: 0,
      bridgeLimit: 3,
      pendingBridgeCount: 0,
    }),
  )
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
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
  vi.useRealTimers()
})

const renderWarning = async () => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })

  const authenticated = createRoute({
    getParentRoute: () => app,
    id: '_authenticated',
    beforeLoad: () => ({ session: { user: { id: userId } } }),
    component: StreakWarning,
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
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )
  await vi.waitFor(() =>
    expect(
      queryClient.getQueryCache().find({ queryKey: streakKeys.account(userId), exact: false })
        ?.state.status,
    ).toBe('success'),
  )
  await act(() => new Promise(resolve => setTimeout(resolve, 0)))
}

test('in the evening a streak that today has not yet kept shows how many answers save it', async () => {
  vi.setSystemTime('2026-12-03T17:00:00.000Z')
  await renderWarning()

  expect(container.textContent).toBe(
    'Twoja seria dni nauki jest zagrożona: jeszcze 2 odpowiedzi dzisiaj.',
  )
})

test('the last missing answer is named in the singular', async () => {
  vi.setSystemTime('2026-12-03T22:59:00.000Z')
  streak = { currentStreak: 5, todayAnswerCount: 2, dailyAnswerThreshold: 3, todayQualifies: false }
  await renderWarning()

  expect(container.textContent).toBe(
    'Twoja seria dni nauki jest zagrożona: jeszcze 1 odpowiedź dzisiaj.',
  )
})

test.each([
  {
    situation: 'before 18:00 Warsaw time',
    at: '2026-12-03T16:59:00.000Z',
    current: {
      currentStreak: 5,
      todayAnswerCount: 1,
      dailyAnswerThreshold: 3,
      todayQualifies: false,
    },
  },
  {
    situation: 'without a streak',
    at: '2026-12-03T20:00:00.000Z',
    current: {
      currentStreak: 0,
      todayAnswerCount: 0,
      dailyAnswerThreshold: 3,
      todayQualifies: false,
    },
  },
  {
    situation: 'once today already counts',
    at: '2026-12-03T20:00:00.000Z',
    current: {
      currentStreak: 6,
      todayAnswerCount: 3,
      dailyAnswerThreshold: 3,
      todayQualifies: true,
    },
  },
])('nothing is at risk $situation', async ({ at, current }) => {
  vi.setSystemTime(at)
  streak = current
  await renderWarning()

  expect(container.textContent).toBe('')
})
