// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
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

import { CategoryQuestionList } from './CategoryQuestionList'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const pathId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b60'
const documentId = ReferenceDocumentId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5c01')
const firstQuestionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b01'
const secondQuestionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b02'

let questions: Array<{ questionId: string; body: string; isFavorite: boolean; hasNote: boolean }>
let requestedPaths: Array<string>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  questions = [
    {
      questionId: firstQuestionId,
      body: 'Kto ustanawia inspektora nadzoru?',
      isFavorite: true,
      hasNote: false,
    },
    {
      questionId: secondQuestionId,
      body: 'Jaka jest minimalna szerokość drzwi?',
      isFavorite: false,
      hasNote: true,
    },
  ]
  requestedPaths = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    requestedPaths.push(new URL(request.url).pathname)

    return Response.json({ data: questions, meta: { hasMore: false } })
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

const renderList = async () => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId }, session: { user: { id: userId } } }),
  })

  const writtenValid = createRoute({ getParentRoute: () => onboarded, id: '_writtenValid' })

  const category = createRoute({
    getParentRoute: () => writtenValid,
    path: 'pisemny/kategoria/$id',
  })

  const page = createRoute({
    getParentRoute: () => category,
    path: '/',
    component: () => <CategoryQuestionList />,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([
        authenticated.addChildren([
          onboarded.addChildren([writtenValid.addChildren([category.addChildren([page])])]),
        ]),
      ]),
    ]),
    history: createMemoryHistory({ initialEntries: [`/pisemny/kategoria/${documentId}`] }),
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

const listedQuestions = () =>
  [...container.querySelectorAll('li')].flatMap(item => {
    const link = item.querySelector('a')

    return link === null ? [] : [[link.textContent, link.getAttribute('href'), item.textContent]]
  })

test('the category’s questions are listed with their marks and open their details', async () => {
  await renderList()

  await vi.waitFor(() =>
    expect(listedQuestions()).toEqual([
      [
        'Kto ustanawia inspektora nadzoru?',
        `/pisemny/pytanie/${firstQuestionId}`,
        'Kto ustanawia inspektora nadzoru?W ulubionychBez notatki',
      ],
      [
        'Jaka jest minimalna szerokość drzwi?',
        `/pisemny/pytanie/${secondQuestionId}`,
        'Jaka jest minimalna szerokość drzwi?Poza ulubionymiMa notatkę',
      ],
    ]),
  )
  expect(requestedPaths).toContain(
    `/api/v1/study/paths/${pathId}/documents/${documentId}/questions`,
  )
})

test('a category without questions says so', async () => {
  questions = []

  await renderList()

  await vi.waitFor(() => expect(container.textContent).toContain('Brak pytań w tej kategorii'))
  expect(listedQuestions()).toEqual([])
})
