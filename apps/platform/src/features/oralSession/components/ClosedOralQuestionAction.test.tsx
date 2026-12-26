// @vitest-environment jsdom
import { OralStudySession } from '@inzpro/api-contracts/modules/oral-study/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { endedStudySession } from '@inzpro/domain/modules/learning/study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { oralSessionQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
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
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from 'vitest'
import { apiHttpClient } from '~platform/lib/api-client'
import { hydrateFromServer } from '~platform/test/hydrate-from-server'

import { ClosedOralQuestionAction } from './ClosedOralQuestionAction'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000002')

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

const session = Schema.decodeSync(OralStudySession)({
  id: '10000000-0000-7000-8000-000000000003',
  kind: 'study',
  category: null,
  status: 'active',
  progress: { total: 2, answered: 1, skipped: 0, percent: 50, currentQuestion: 2 },
  createdAt: '2026-11-13T12:00:00.000Z',
  endedAt: null,
})

const endedSession: typeof session = { ...session, status: endedStudySession }

const sessionOptions = oralSessionQueryOptions(apiHttpClient, userId, {
  params: { qualificationPathId: pathId, sessionId: session.id },
})

const actionPage = async (client = queryClient) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId }, session: { user: { id: userId } } }),
  })

  const index = createRoute({
    getParentRoute: () => onboarded,
    path: '/',
    component: () => <ClosedOralQuestionAction sessionId={session.id} />,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([index])])]),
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

const offered = (host: Element) =>
  [...host.querySelectorAll('button, a')].map(element => element.textContent)

const sessionResponse = (stored: typeof session) =>
  Response.json(Schema.encodeSync(OralStudySession)(stored))

const unreadableResponse = () => new Response(null, { status: 500 })

test.each([
  { state: 'open', storedSession: session, step: 'Następne pytanie' },
  {
    state: 'ended',
    storedSession: endedSession,
    step: 'Zobacz podsumowanie',
  },
])(
  'the server render of a closed question in an $state session reads the session and hydrates',
  async ({ storedSession, step }) => {
    vi.stubGlobal('fetch', async () => sessionResponse(storedSession))
    const serverClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    onTestFinished(() => serverClient.clear())
    queryClient.setQueryData(sessionOptions.queryKey, storedSession)

    const { host, server } = await hydrateFromServer({
      container,
      serverPage: await actionPage(serverClient),
      browserPage: await actionPage(),
    })

    for (const rendered of [server, host]) {
      expect(offered(rendered)).toEqual([step])
    }
  },
)

const renderAction = async () => {
  const page = await actionPage()

  await act(async () => root.render(page))
}

test('a session being read offers no next step yet', async () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}))

  await renderAction()

  expect(queryClient.getQueryState(sessionOptions.queryKey)?.status).toBe('pending')
  expect(offered(container)).toEqual([])
  expect(container.querySelector('[role="alert"]')).toBeNull()
})

test.each([
  {
    trigger: 'an invalidation',
    again: () =>
      act(async () => queryClient.invalidateQueries({ queryKey: sessionOptions.queryKey })),
  },
  {
    trigger: 'opening the question again',
    again: async () => {
      await act(async () => root.unmount())
      root = createRoot(container)
      await renderAction()
    },
  },
])(
  'a session that cannot be read offers no next step until $trigger reads it',
  async ({ again }) => {
    let respond = unreadableResponse
    vi.stubGlobal('fetch', async () => respond())

    await renderAction()

    await vi.waitFor(() => {
      expect(queryClient.getQueryState(sessionOptions.queryKey)?.status).toBe('error')
      expect(queryClient.isFetching()).toBe(0)
    })
    expect(offered(container)).toEqual([])
    expect(container.querySelector('[role="alert"]')).toBeNull()

    respond = () => sessionResponse(session)
    await again()

    await vi.waitFor(() => expect(offered(container)).toEqual(['Następne pytanie']))
  },
)
