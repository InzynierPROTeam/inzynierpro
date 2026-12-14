// @vitest-environment jsdom
import { UserId } from '@inzpro/domain/modules/identity/user'
import { profileNameMaxLength } from '@inzpro/domain/modules/profiles/profile'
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

import { ProfileNameForm } from './ProfileNameForm'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const close = () => {}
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

const submitName = async (name: string) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })

  const authenticated = createRoute({
    getParentRoute: () => app,
    id: '_authenticated',
    beforeLoad: () => ({ session: { user: { id: userId, name } } }),
  })

  const profile = createRoute({
    getParentRoute: () => authenticated,
    path: 'profil',
    component: () => <ProfileNameForm onDone={close} />,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([app.addChildren([authenticated.addChildren([profile])])]),
    history: createMemoryHistory({ initialEntries: ['/profil'] }),
  })

  await router.load()
  await act(async () =>
    root.render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )
  await act(async () =>
    container
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
  )
}

test.each([
  ['an empty name', ''],
  ['a name of whitespace only', '   '],
])('the form asks for a name when given %s', async (_, name) => {
  await submitName(name)

  expect(container.textContent).toContain('Wpisz nazwę profilu.')
})

test('the form rejects a name that is too long after trimming', async () => {
  await submitName('a'.repeat(profileNameMaxLength + 1))

  expect(container.textContent).toContain(
    `Nazwa może mieć maksymalnie ${profileNameMaxLength} znaków.`,
  )
})

test('the form measures the trimmed name', async () => {
  vi.stubGlobal('fetch', () => new Promise<Response>(() => {}))

  await submitName(`  ${'a'.repeat(profileNameMaxLength)}  `)

  expect(container.querySelector('[aria-invalid="true"]')).toBeNull()
})
