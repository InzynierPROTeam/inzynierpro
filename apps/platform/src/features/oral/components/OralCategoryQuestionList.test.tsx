// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { paragraphs } from '@inzpro/rich-content/rich-content'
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

import { OralCategoryQuestionList } from './OralCategoryQuestionList'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const pathId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b60'
const categoryId = OralQuestionCategoryId.make('0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5c01')
const firstQuestionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b01'
const secondQuestionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b02'

let questions: Array<{ questionId: string; body: unknown; isFavorite: boolean; hasNote: boolean }>
let requestedPaths: Array<string>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  questions = [
    {
      questionId: firstQuestionId,
      body: { content: paragraphs('Omów obowiązki kierownika budowy.'), assets: [] },
      isFavorite: true,
      hasNote: true,
    },
    {
      questionId: secondQuestionId,
      body: { content: paragraphs('Kiedy wymagane jest pozwolenie na budowę?'), assets: [] },
      isFavorite: false,
      hasNote: false,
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

  const oralValid = createRoute({ getParentRoute: () => onboarded, id: '_oralValid' })

  const category = createRoute({ getParentRoute: () => oralValid, path: 'ustny/kategoria/$id' })

  const page = createRoute({
    getParentRoute: () => category,
    path: '/',
    component: () => <OralCategoryQuestionList />,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([
        authenticated.addChildren([
          onboarded.addChildren([oralValid.addChildren([category.addChildren([page])])]),
        ]),
      ]),
    ]),
    history: createMemoryHistory({ initialEntries: [`/ustny/kategoria/${categoryId}`] }),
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
        'Omów obowiązki kierownika budowy.',
        `/ustny/pytanie/${firstQuestionId}`,
        'Omów obowiązki kierownika budowy.W ulubionychMa notatkę',
      ],
      [
        'Kiedy wymagane jest pozwolenie na budowę?',
        `/ustny/pytanie/${secondQuestionId}`,
        'Kiedy wymagane jest pozwolenie na budowę?Poza ulubionymiBez notatki',
      ],
    ]),
  )
  expect(requestedPaths).toContain(
    `/api/v1/study/paths/${pathId}/oral/categories/${categoryId}/questions`,
  )
})

test('a category without questions says so', async () => {
  questions = []

  await renderList()

  await vi.waitFor(() => expect(container.textContent).toContain('Brak pytań w tej kategorii'))
  expect(listedQuestions()).toEqual([])
})
