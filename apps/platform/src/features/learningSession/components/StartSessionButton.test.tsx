// @vitest-environment jsdom
import { SessionPreviewResponse } from '@inzpro/api-contracts/modules/written-study/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  latestSessionQueryOptions,
  sessionPreviewQueryOptions,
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
import { Schema } from 'effect'
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { apiHttpClient } from '~platform/lib/api-client'

import { StartLearningSessionSection } from './StartLearningSessionSection'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')
const documentId = ReferenceDocumentId.make('10000000-0000-7000-8000-000000000003')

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

const previewOf = (availableQuestionCount: number) => ({
  qualificationPathId: pathId,
  document: {
    id: documentId,
    abbreviation: 'PB',
    title: 'Prawo budowlane',
    availableQuestionCount,
    completedQuestionCount: 0,
  },
  mode: 'written-study',
  questionSelection: 'uncovered',
  availableQuestionCount,
  settings: {
    defaultQuestionCount: availableQuestionCount,
    canChangeQuestionCount: false,
    minimumQuestionCount: availableQuestionCount,
    maximumQuestionCount: availableQuestionCount,
  },
})

const params = { qualificationPathId: pathId }

const latestOptions = latestSessionQueryOptions(apiHttpClient, userId, {
  params,
  query: { documentId },
})

const previewOptions = sessionPreviewQueryOptions(apiHttpClient, userId, {
  params,
  query: { documentId, fromDocumentId: undefined },
})

const renderSection = async () => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({
      selectedPath: {
        id: pathId,
        specialization: { name: 'Konstrukcyjno-budowlana' },
        qualificationKind: { name: 'Wykonawcze' },
        qualificationScope: { name: 'Bez ograniczeń' },
      },
      session: { user: { id: userId } },
    }),
  })

  const written = createRoute({ getParentRoute: () => onboarded, id: '_writtenValid' })

  const start = createRoute({
    getParentRoute: () => written,
    path: '/pisemny/start',
    validateSearch: () => ({ 'akt-prawny': documentId }),
    component: StartLearningSessionSection,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([
        authenticated.addChildren([onboarded.addChildren([written.addChildren([start])])]),
      ]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/pisemny/start'] }),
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

test('a cached preview cannot start a session while it is being refreshed', async () => {
  const answer = Promise.withResolvers<void>()

  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    await answer.promise

    return Response.json(new Request(input, init).url.includes('latest') ? null : previewOf(4))
  })
  queryClient.setQueryData(latestOptions.queryKey, null)
  queryClient.setQueryData(
    previewOptions.queryKey,
    Schema.decodeUnknownSync(SessionPreviewResponse)(previewOf(5)),
  )
  await queryClient.invalidateQueries()

  await renderSection()

  expect(startButton()?.disabled).toBe(true)

  await act(async () => answer.resolve())
  await vi.waitFor(() => expect(startButton()?.disabled).toBe(false))
})
