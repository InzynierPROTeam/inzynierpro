import type { Permission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QueryClient, QueryClientProvider, type QueryKey } from '@tanstack/react-query'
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
import { afterEach, beforeEach, vi } from 'vitest'

export const userId = UserId.make('10000000-0000-7000-8000-000000000001')

export const staffPage = (path: string, entry: string) => {
  const api = vi.fn(
    (_url: URL, _init?: RequestInit): Promise<Response> => new Promise<Response>(() => {}),
  )

  let root: Root
  let container: HTMLDivElement
  let queryClient: QueryClient

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('scrollTo', () => undefined)
    vi.stubGlobal('fetch', api)
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    queryClient.clear()
    document.body.replaceChildren()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  const render = async (component: React.FC, ...permissions: ReadonlyArray<Permission>) => {
    const rootRoute = createRootRoute({ component: Outlet })

    const authenticated = createRoute({
      getParentRoute: () => rootRoute,
      id: '_authenticated',
      component: Outlet,
    })

    const staff = createRoute({
      getParentRoute: () => authenticated,
      id: '_staff',
      beforeLoad: () => ({ session: { user: { id: userId }, role: staffRole, permissions } }),
      component: Outlet,
    })

    const page = createRoute({
      getParentRoute: () => staff,
      path,
      component,
    })

    const router = createRouter({
      routeTree: rootRoute.addChildren([authenticated.addChildren([staff.addChildren([page])])]),
      history: createMemoryHistory({
        initialEntries: [entry],
      }),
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

  const sentPayload = async () => {
    const write = api.mock.calls.find(([, init]) => init?.method !== 'GET')

    return Schema.decodeUnknownSync(Schema.Json)(await new Response(write?.[1]?.body).json())
  }

  const preload = <Data,>(queryKey: QueryKey, data: Data) =>
    queryClient.setQueryData(queryKey, data)

  const isInvalidated = (queryKey: QueryKey) => queryClient.getQueryState(queryKey)?.isInvalidated

  return { api, isInvalidated, preload, render, sentPayload }
}

export const button = (name: string, scope: ParentNode = document) =>
  [...scope.querySelectorAll('button')].find(
    element => (element.getAttribute('aria-label') ?? element.textContent) === name,
  )

export const press = async (name: string, scope: ParentNode = document) => {
  const element = button(name, scope)

  if (!element) {
    throw new Error(`No button named ${name}`)
  }

  await act(async () => element.click())
}

export const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')!

export const type = async (field: HTMLTextAreaElement, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(field, value)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
