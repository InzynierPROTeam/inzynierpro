// @vitest-environment jsdom
import type { Ranking } from '@inzpro/api-contracts/modules/rankings/responses'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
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
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { LearningAchievementsSection } from './LearningAchievementsSection'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const examSessionId = ExamSessionId.make('10000000-0000-4000-8000-000000000002')

const viewer = {
  position: 3,
  userId,
  name: 'Anna Nowak',
  image: null,
  xp: 25,
  profileVisible: true,
}

let root: Root
let container: HTMLDivElement
let queryClient: QueryClient
let rankingResponse: () => Response | Promise<Response>

const ranking = (body: typeof Ranking.Encoded) => Response.json(body)

beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  rankingResponse = () => ranking({ entries: [viewer], viewer })
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : input)

    if (url.pathname !== `/api/v1/rankings/exam-sessions/${examSessionId}`) {
      throw new Error(`Unexpected request for ${url.pathname}`)
    }

    return rankingResponse()
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  queryClient.clear()
  container.remove()
  vi.unstubAllGlobals()
})

const renderAchievements = async () => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })

  const authenticated = createRoute({
    getParentRoute: () => app,
    id: '_authenticated',
    beforeLoad: () => ({ session: { user: { id: userId } } }),
  })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { goal: { examSessionId } } }),
  })

  const start = createRoute({
    getParentRoute: () => onboarded,
    path: 'start',
    component: LearningAchievementsSection,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([start])])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/start'] }),
  })

  await router.load()
  await act(async () =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )
}

it('keeps both destinations available while loading the exam session position', async () => {
  const pendingRanking = Promise.withResolvers<Response>()
  rankingResponse = () => pendingRanking.promise

  await renderAchievements()

  expect(container.querySelector('a[href="/profil/odznaki"]')?.textContent).toBe('Moje odznaki')
  expect(container.querySelector('a[href="/ranking"]')?.textContent).toBe('Ranking')
  expect(container.textContent).not.toContain('Twoje miejsce:')

  await act(async () => pendingRanking.resolve(ranking({ entries: [viewer], viewer })))

  await vi.waitFor(() => expect(container.textContent).toContain('Twoje miejsce: 3'))
})

it('explains how to enter the ranking when the learner has no position yet', async () => {
  rankingResponse = () => ranking({ entries: [viewer], viewer: null })

  await renderAchievements()

  await vi.waitFor(() => expect(container.textContent).toContain('Poza rankingiem'))
})

it('can retry a failed ranking while the badges link remains available', async () => {
  rankingResponse = () => new Response(null, { status: 500 })

  await renderAchievements()

  await vi.waitFor(() => {
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      'Nie udało się wczytać rankingu',
    )
    expect(container.querySelector('a[href="/profil/odznaki"]')?.textContent).toBe('Moje odznaki')
  })

  rankingResponse = () => ranking({ entries: [viewer], viewer })
  await act(async () =>
    container.querySelector<HTMLButtonElement>('[role="alert"] button')?.click(),
  )

  await vi.waitFor(() => {
    expect(container.querySelector('[role="alert"]')).toBeNull()
    expect(container.textContent).toContain('Twoje miejsce: 3')
  })
})
