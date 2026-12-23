// @vitest-environment jsdom
import { InternalServerError } from '@inzpro/api-contracts/utils/api-error'
import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { Toaster } from '@inzpro/ui/components/toast'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { DateTime, Schema } from 'effect'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { DeleteAccountSection } from './DeleteAccountSection'

let respond: () => Response
let readSession: () => Response
let deletions: number
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient
let router: ReturnType<typeof createAppRouter>

const signedInSession = {
  sessionId: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b70',
  user: {
    id: '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a',
    email: 'kandydat@example.com',
    name: '',
    image: null,
  },
  role: 'user',
  permissions: [],
}

const failure = () =>
  Response.json(
    Schema.encodeSync(InternalServerError)(
      new InternalServerError({ type: 'internal_server_error', message: 'Failure' }),
    ),
    { status: 500 },
  )

const createAppRouter = () => {
  const rootRoute = createRootRoute({ component: Outlet })

  const home = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => <h1>Strona główna</h1>,
  })

  const profile = createRoute({
    getParentRoute: () => rootRoute,
    path: 'profil',
    component: () => <h1>Profil użytkownika</h1>,
  })

  const signIn = createRoute({
    getParentRoute: () => rootRoute,
    path: 'logowanie',
    component: () => <h1>Logowanie</h1>,
  })

  const accountDeletion = createRoute({
    getParentRoute: () => rootRoute,
    path: 'profil/usun-konto',
    component: DeleteAccountSection,
  })

  return createRouter({
    routeTree: rootRoute.addChildren([home, profile, signIn, accountDeletion]),
    history: createMemoryHistory({ initialEntries: ['/profil/usun-konto'] }),
  })
}

beforeEach(() => {
  deletions = 0
  readSession = () => Response.json(signedInSession)
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (new Request(input, init).method !== 'DELETE') {
      return readSession()
    }

    deletions++

    return respond()
  })
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  router = createAppRouter()
})

afterEach(async () => {
  await act(async () => root.unmount())
  queryClient.clear()
  container.remove()
  vi.unstubAllGlobals()
})

const renderAccountDeletion = async () => {
  await router.load()
  await act(async () =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <Toaster>
          <RouterProvider router={router} />
        </Toaster>
      </QueryClientProvider>,
    ),
  )
}

const click = async (selector: 'a' | 'button', name: string) => {
  const element = [...container.querySelectorAll<HTMLElement>(selector)].find(
    candidate => candidate.textContent === name,
  )

  if (element === undefined) {
    throw new Error(`Missing ${selector} ${name}`)
  }

  await act(async () => element.click())
}

const buttonDisabled = (name: string) =>
  [...container.querySelectorAll('button')].find(candidate => candidate.textContent === name)
    ?.disabled

it('explains what is deleted and returns to the profile on cancel without deleting', async () => {
  respond = () => new Response(null, { status: 204 })
  await renderAccountDeletion()

  expect(container.textContent).toContain('Usuniemy wszystkie dane powiązane z Twoim kontem')
  expect(container.textContent).toContain('Tej operacji nie można cofnąć')

  await click('a', 'Anuluj')

  await vi.waitFor(() => expect(container.textContent).toContain('Profil użytkownika'))
  expect(router.state.location.pathname).toBe('/profil')
  expect(deletions).toBe(0)
})

it('deletes the account, forgets cached data and returns home', async () => {
  respond = () => new Response(null, { status: 204 })
  queryClient.setQueryData(['profile'], { name: 'Learner' })
  await renderAccountDeletion()
  await click('button', 'Usuń konto')

  await vi.waitFor(() => expect(container.textContent).toContain('Strona główna'))
  await vi.waitFor(() => expect(document.body.textContent).toContain('Konto zostało usunięte.'))
  expect(router.state.location.pathname).toBe('/')
  expect(queryClient.getQueryData(['profile'])).toBeUndefined()
  expect(deletions).toBe(1)
})

it('stays on the page after a failure so the deletion can be retried', async () => {
  respond = failure
  await renderAccountDeletion()
  await click('button', 'Usuń konto')

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain('Nie udało się usunąć konta. Spróbuj ponownie.'),
  )
  expect(router.state.location.pathname).toBe('/profil/usun-konto')

  respond = () => new Response(null, { status: 204 })
  await vi.waitFor(() => expect(buttonDisabled('Usuń konto')).toBe(false))
  await click('button', 'Usuń konto')

  await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'))
  expect(deletions).toBe(2)
})

it('sends a user signed out by a failed deletion to the sign-in page', async () => {
  respond = failure
  readSession = () => Response.json(null)
  queryClient.setQueryData(['profile'], { name: 'Learner' })
  queryClient.setQueryData(identityKeys.getCurrentSession({}), signedInSession, {
    updatedAt: DateTime.toEpochMillis(DateTime.add(DateTime.nowUnsafe(), { minutes: 5 })),
  })
  await renderAccountDeletion()
  await click('button', 'Usuń konto')

  await vi.waitFor(() => expect(container.textContent).toContain('Logowanie'))
  expect(router.state.location.pathname).toBe('/logowanie')
  expect(router.state.location.search).toEqual({ redirect: '/profil/usun-konto' })
  expect(queryClient.getQueryData(['profile'])).toBeUndefined()
})
