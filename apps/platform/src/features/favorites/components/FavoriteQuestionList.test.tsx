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

import { FavoriteQuestionList } from './FavoriteQuestionList'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const pathId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b60'
const statute = { id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5c01', title: 'Prawo budowlane' }
const regulation = { id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5c02', title: 'Warunki techniczne' }
const firstQuestionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b01'
const secondQuestionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b02'

let favorites: Array<{ questionId: string; body: string; document: typeof statute }>
let sent: Array<{ method: string; path: string; documentId: string | null }>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  favorites = [
    { questionId: firstQuestionId, body: 'Kto ustanawia inspektora nadzoru?', document: statute },
    {
      questionId: secondQuestionId,
      body: 'Jaka jest minimalna szerokość drzwi?',
      document: regulation,
    },
  ]
  sent = []
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    const url = new URL(request.url)
    sent.push({
      method: request.method,
      path: url.pathname,
      documentId: url.searchParams.get('documentId'),
    })

    if (request.method === 'DELETE') {
      const questionId = url.pathname.split('/').at(-1)
      favorites = favorites.filter(favorite => favorite.questionId !== questionId)

      return Response.json({ questionId, isFavorite: false })
    }

    const documentId = url.searchParams.get('documentId')

    return Response.json({
      data: favorites.filter(
        favorite => documentId === null || favorite.document.id === documentId,
      ),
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

const renderList = async (documentId?: ReferenceDocumentId) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId }, session: { user: { id: userId } } }),
  })

  const writtenValid = createRoute({ getParentRoute: () => onboarded, id: '_writtenValid' })

  const page = createRoute({
    getParentRoute: () => writtenValid,
    path: 'nauka/ulubione',
    component: () => <FavoriteQuestionList documentId={documentId} />,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([
        authenticated.addChildren([onboarded.addChildren([writtenValid.addChildren([page])])]),
      ]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/nauka/ulubione'] }),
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

const listedLinks = () =>
  [...container.querySelectorAll('li a')].map(link => [link.textContent, link.getAttribute('href')])

test('favourites are listed with their category and open as read-only cards', async () => {
  await renderList()

  await vi.waitFor(() => expect(listedLinks()).toHaveLength(2))
  expect(listedLinks()).toEqual([
    ['Kto ustanawia inspektora nadzoru?', `/nauka/pytanie/${firstQuestionId}`],
    ['Jaka jest minimalna szerokość drzwi?', `/nauka/pytanie/${secondQuestionId}`],
  ])
  expect(container.querySelector('li')?.textContent).toContain('Prawo budowlane')
})

test('removing a favourite takes it off the list', async () => {
  await renderList()

  await vi.waitFor(() => expect(listedLinks()).toHaveLength(2))

  const removeFirst = container.querySelector<HTMLButtonElement>('li button[aria-pressed="true"]')

  await act(async () => removeFirst?.click())

  await vi.waitFor(() =>
    expect(listedLinks()).toEqual([
      ['Jaka jest minimalna szerokość drzwi?', `/nauka/pytanie/${secondQuestionId}`],
    ]),
  )
  expect(sent).toContainEqual({
    method: 'DELETE',
    path: `/api/v1/study/paths/${pathId}/favorites/${firstQuestionId}`,
    documentId: null,
  })
})

test('a category lists only its own favourites', async () => {
  await renderList(ReferenceDocumentId.make(regulation.id))

  await vi.waitFor(() =>
    expect(listedLinks()).toEqual([
      ['Jaka jest minimalna szerokość drzwi?', `/nauka/pytanie/${secondQuestionId}`],
    ]),
  )
  expect(sent).toContainEqual({
    method: 'GET',
    path: `/api/v1/study/paths/${pathId}/favorite-questions`,
    documentId: regulation.id,
  })
})
