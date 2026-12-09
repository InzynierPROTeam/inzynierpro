// @vitest-environment jsdom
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
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { MaterialUpdateSection } from './MaterialUpdateSection'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const pathId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b60'
const materialUpdateId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b61'

const writtenQuestion = (
  questionId: string,
  change: string,
  document: { code: string; title: string },
) => ({
  questionId,
  change,
  changedAt: '2026-12-08T10:30:00.000Z',
  isWithdrawn: change === 'withdrawn',
  body: `Pytanie ${questionId.slice(-2)}`,
  document,
})

const statute = { code: 'prawo-budowlane', title: 'Prawo budowlane' }
const regulation = { code: 'warunki-techniczne', title: 'Warunki techniczne' }

const writtenQuestions = [
  writtenQuestion('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b01', 'updated', statute),
  writtenQuestion('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b02', 'withdrawn', statute),
  writtenQuestion('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b03', 'new', regulation),
]

let requests: Array<string>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  requests = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const { pathname } = new URL(new Request(input, init).url)
    requests.push(pathname)

    return Response.json({
      data: pathname.endsWith('/written-questions') ? writtenQuestions : [],
      meta: { hasMore: false },
    })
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

const renderSection = async (accessScope: 'written' | 'oral' | 'both') => {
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
    beforeLoad: () => ({
      selectedPath: {
        id: pathId,
        accessScope,
        specialization: { name: 'Konstrukcyjno-budowlana' },
      },
    }),
  })

  const page = createRoute({
    getParentRoute: () => onboarded,
    path: 'aktualizacje/$materialUpdateId',
    component: MaterialUpdateSection,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([page])])]),
    ]),
    history: createMemoryHistory({ initialEntries: [`/aktualizacje/${materialUpdateId}`] }),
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

test('changed written questions are listed with their source and open as cards unless withdrawn', async () => {
  await renderSection('written')

  await vi.waitFor(() => expect(container.textContent).toContain('Pytanie 03'))

  expect(container.textContent).toContain('Prawo budowlane')
  expect(container.textContent).toContain('8 grudnia 2026, Prawo budowlane')
  expect(container.textContent).toContain('Warunki techniczne')
  expect(container.textContent).toContain('Zaktualizowane')
  expect(container.textContent).toContain('Wycofane')
  expect(container.textContent).toContain('Nowe')
  expect([...container.querySelectorAll('a')].map(link => link.getAttribute('href'))).toEqual([
    '/pisemny/pytanie/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b01',
    '/pisemny/pytanie/0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b03',
  ])
})

test('only the exam parts in the learner scope are listed', async () => {
  await renderSection('written')

  await vi.waitFor(() => expect(container.textContent).toContain('Pytania pisemne'))
  expect(container.textContent).not.toContain('Pytania ustne')
  expect(requests.every(path => path.endsWith('/written-questions'))).toBe(true)
})

test('a part without changes says so', async () => {
  await renderSection('oral')

  await vi.waitFor(() => expect(container.textContent).toContain('Brak zmian w pytaniach ustnych.'))
  expect(container.textContent).not.toContain('Pytania pisemne')
})
