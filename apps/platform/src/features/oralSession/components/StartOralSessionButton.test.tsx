// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { oralSessionPreviewQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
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
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { apiHttpClient } from '~platform/lib/api-client'

import { StartOralSessionButton } from './StartOralSessionButton'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')
const categoryId = OralQuestionCategoryId.make('10000000-0000-7000-8000-000000000003')

let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  queryClient.clear()
  container.remove()
  vi.unstubAllGlobals()
})

const previewOptions = oralSessionPreviewQueryOptions(apiHttpClient, userId, {
  params: { qualificationPathId: pathId },
  query: { categoryId, fromCategoryId: undefined, questionScope: pathOralQuestionScope },
})

const renderButton = async () => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({
      selectedPath: {
        id: pathId,
      },
      session: { user: { id: userId } },
    }),
  })

  const start = createRoute({
    getParentRoute: () => onboarded,
    path: '/ustny/start',
    component: () => (
      <StartOralSessionButton
        categoryId={categoryId}
        questionCount={QuestionCount.make(5)}
        questionScope={pathOralQuestionScope}
      />
    ),
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([start])])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/ustny/start'] }),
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

const startButton = () =>
  [...container.querySelectorAll('button')].find(button => button.textContent === 'Zacznij sesję')

test('a session cannot be started while the preview is being refreshed', async () => {
  const answer = Promise.withResolvers<void>()

  vi.stubGlobal('fetch', async () => {
    await answer.promise

    return Response.json(null)
  })
  const refresh = queryClient.query(previewOptions)

  await renderButton()

  expect(startButton()?.disabled).toBe(true)

  await act(async () => answer.resolve())
  await refresh
  await vi.waitFor(() => expect(startButton()?.disabled).toBe(false))
})
