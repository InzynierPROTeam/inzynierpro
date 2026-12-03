// @vitest-environment jsdom
import { InternalServerError } from '@inzpro/api-contracts/utils/api-error'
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
import { Schema } from 'effect'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { DeleteAccountDialog } from './DeleteAccountDialog'

let respond: () => Response
let deletions: number
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient
let router: ReturnType<typeof createAppRouter>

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
    component: DeleteAccountDialog,
  })

  return createRouter({
    routeTree: rootRoute.addChildren([home, profile]),
    history: createMemoryHistory({ initialEntries: ['/profil'] }),
  })
}

beforeEach(() => {
  deletions = 0
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    if (new Request(input, init).method === 'DELETE') {
      deletions++
    }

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

const renderProfile = async () => {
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

const dialog = () =>
  [...document.body.querySelectorAll('[role="dialog"]')].find(candidate =>
    candidate.textContent?.includes('Usunąć konto?'),
  ) ?? null

const click = async (scope: ParentNode | null, name: string) => {
  const button = [...(scope?.querySelectorAll('button') ?? [])].find(
    candidate => candidate.textContent === name,
  )

  if (button === undefined) {
    throw new Error(`Missing button ${name}`)
  }

  await act(async () => button.click())
}

const openDialog = async () => {
  await click(container, 'Usuń konto')
  await vi.waitFor(() => expect(dialog()).not.toBeNull())
}

it('explains what is deleted and closes on cancel without deleting', async () => {
  respond = () => new Response(null, { status: 204 })
  await renderProfile()
  await openDialog()

  expect(dialog()?.textContent).toContain('notatki i ulubione pytania')
  expect(dialog()?.textContent).toContain('podpisane jako „usunięty użytkownik”')

  await click(dialog(), 'Anuluj')

  await vi.waitFor(() => expect(dialog()).toBeNull())
  expect(deletions).toBe(0)
})

it('deletes the account, forgets cached data and returns home', async () => {
  respond = () => new Response(null, { status: 204 })
  queryClient.setQueryData(['profile'], { name: 'Learner' })
  await renderProfile()
  await openDialog()
  await click(dialog(), 'Usuń konto')

  await vi.waitFor(() => expect(container.textContent).toContain('Strona główna'))
  await vi.waitFor(() => expect(document.body.textContent).toContain('Konto zostało usunięte.'))
  expect(router.state.location.pathname).toBe('/')
  expect(queryClient.getQueryData(['profile'])).toBeUndefined()
  expect(deletions).toBe(1)
})

it('keeps the dialog open after a failure so the deletion can be retried', async () => {
  respond = () =>
    Response.json(
      Schema.encodeSync(InternalServerError)(
        new InternalServerError({ type: 'internal_server_error', message: 'Failure' }),
      ),
      { status: 500 },
    )
  await renderProfile()
  await openDialog()
  await click(dialog(), 'Usuń konto')

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain('Nie udało się usunąć konta. Spróbuj ponownie.'),
  )
  expect(router.state.location.pathname).toBe('/profil')
  expect(dialog()).not.toBeNull()

  respond = () => new Response(null, { status: 204 })
  await click(dialog(), 'Usuń konto')

  await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'))
  expect(deletions).toBe(2)
})
