import { WrittenRevision } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { Permission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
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

export const userId = UserId.make('10000000-0000-4000-8000-000000000001')

export const questionId = WrittenQuestionId.make('20000000-0000-4000-8000-000000000001')

export const draftRevisionId = '30000000-0000-4000-8000-000000000001'

export const publishedRevisionId = '30000000-0000-4000-8000-000000000002'

export const encodedRevision = (
  overrides: Partial<typeof WrittenRevision.Encoded> = {},
): typeof WrittenRevision.Encoded => ({
  revisionId: draftRevisionId,
  changeKind: null,
  origin: 'manual',
  authorName: 'Anna Nowak',
  createdAt: '2026-01-01T12:00:00.000Z',
  publishedAt: null,
  withdrawnAt: null,
  isCurrent: false,
  version: 1,
  body: 'Treść pierwsza',
  answers: ['Pierwsza', 'Druga', 'Trzecia'].map((text, index) => ({
    id: `40000000-0000-4000-8000-00000000000${index + 1}`,
    text,
    isCorrect: index === 0,
    selectionCount: 0,
  })),
  explanation: {
    content: { version: 1, doc: { type: 'doc', content: [{ type: 'paragraph' }] } },
    assets: [],
  },
  withdrawalReason: null,
  references: [],
  verification: null,
  answerCount: 0,
  correctCount: 0,
  ...overrides,
})

export const revision = (overrides: Partial<typeof WrittenRevision.Encoded> = {}) =>
  Schema.decodeSync(WrittenRevision)(encodedRevision(overrides))

export const questionPage = () => {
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
      path: 'content/written-questions/$questionId',
      component,
    })

    const router = createRouter({
      routeTree: rootRoute.addChildren([authenticated.addChildren([staff.addChildren([page])])]),
      history: createMemoryHistory({
        initialEntries: [`/content/written-questions/${questionId}`],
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

    return new Response(write?.[1]?.body).json()
  }

  const preload = <Data,>(queryKey: QueryKey, data: Data) =>
    queryClient.setQueryData(queryKey, data)

  return { api, preload, render, sentPayload }
}

export const button = (name: string, scope: ParentNode = document) =>
  [...scope.querySelectorAll('button')].find(element => element.textContent === name)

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
