// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  oralFavoritesPreviewQueryOptions,
  oralReviewPreviewQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import {
  favoritesPreviewQueryOptions,
  reviewPreviewQueryOptions,
} from '@inzpro/queries/modules/written-study/queries'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { StartFavoritesSessionButton } from '~platform/features/favorites/components/StartFavoritesSessionButton'
import { StartOralFavoritesSessionButton } from '~platform/features/oralFavorites/components/StartOralFavoritesSessionButton'
import { StartOralReviewSessionButton } from '~platform/features/oralReviews/components/StartOralReviewSessionButton'
import { StartReviewSessionButton } from '~platform/features/reviews/components/StartReviewSessionButton'
import { apiHttpClient } from '~platform/lib/api-client'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')
const params = { qualificationPathId: pathId }
const questionCount = QuestionCount.make(5)

let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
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

const renderOnPath = async (element: React.ReactElement) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId }, session: { user: { id: userId } } }),
  })

  const start = createRoute({
    getParentRoute: () => onboarded,
    path: '/start',
    component: () => element,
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

const startButtons = [
  {
    kind: 'review',
    button: (
      <StartReviewSessionButton
        documentId={undefined}
        questionCount={questionCount}
      />
    ),
    refreshPreview: () =>
      queryClient.query(
        reviewPreviewQueryOptions(apiHttpClient, userId, {
          params,
          query: { documentId: undefined },
        }),
      ),
  },
  {
    kind: 'favorites',
    button: (
      <StartFavoritesSessionButton
        documentId={undefined}
        questionCount={questionCount}
      />
    ),
    refreshPreview: () =>
      queryClient.query(
        favoritesPreviewQueryOptions(apiHttpClient, userId, {
          params,
          query: { documentId: undefined },
        }),
      ),
  },
  {
    kind: 'oral review',
    button: (
      <StartOralReviewSessionButton
        categoryId={undefined}
        questionCount={questionCount}
        questionScope={pathOralQuestionScope}
      />
    ),
    refreshPreview: () =>
      queryClient.query(
        oralReviewPreviewQueryOptions(apiHttpClient, userId, {
          params,
          query: { categoryId: undefined, questionScope: pathOralQuestionScope },
        }),
      ),
  },
  {
    kind: 'oral favorites',
    button: (
      <StartOralFavoritesSessionButton
        categoryId={undefined}
        questionCount={questionCount}
      />
    ),
    refreshPreview: () =>
      queryClient.query(
        oralFavoritesPreviewQueryOptions(apiHttpClient, userId, {
          params,
          query: { categoryId: undefined },
        }),
      ),
  },
]

describe.each(startButtons)('the $kind start button', ({ button, refreshPreview }) => {
  test('is disabled while its preview is being refreshed', async () => {
    const answer = Promise.withResolvers<void>()

    vi.stubGlobal('fetch', async () => {
      await answer.promise

      return Response.json(null)
    })
    const refresh = refreshPreview()

    await renderOnPath(button)

    expect(container.querySelector('button')?.disabled).toBe(true)

    await act(async () => answer.resolve())
    await refresh
    await vi.waitFor(() => expect(container.querySelector('button')?.disabled).toBe(false))
  })
})
