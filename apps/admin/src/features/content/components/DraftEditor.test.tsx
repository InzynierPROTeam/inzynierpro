// @vitest-environment jsdom
import { WrittenRevision } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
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
import React, { act, useEffect, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { DraftEditor } from './DraftEditor'

const api = vi.fn((_url: URL, _init?: RequestInit) => new Promise<Response>(() => {}))

const sentPayload = async () => new Response(api.mock.calls[0]?.[1]?.body).json()

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const questionId = WrittenQuestionId.make('20000000-0000-4000-8000-000000000001')

const revision = (version: number, body: string) =>
  Schema.decodeSync(WrittenRevision)({
    revisionId: '30000000-0000-4000-8000-000000000001',
    changeKind: null,
    origin: 'manual',
    authorName: 'Anna Nowak',
    createdAt: '2026-01-01T12:00:00.000Z',
    publishedAt: null,
    withdrawnAt: null,
    isCurrent: false,
    version,
    body,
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
    answerCount: 0,
    correctCount: 0,
  })

let root: Root
let container: HTMLDivElement
let queryClient: QueryClient
let receive: (next: WrittenRevision) => void

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  vi.stubGlobal('fetch', api)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  queryClient = new QueryClient()
})

afterEach(async () => {
  await act(async () => root.unmount())
  queryClient.clear()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const Editor = () => {
  const [current, setCurrent] = useState(() => revision(1, 'Treść pierwsza'))

  useEffect(() => {
    receive = setCurrent
  }, [])

  return (
    <DraftEditor
      revision={current}
      discardWarning="Wersja robocza zniknie."
    />
  )
}

const render = async () => {
  const rootRoute = createRootRoute({ component: Outlet })

  const authenticated = createRoute({
    getParentRoute: () => rootRoute,
    id: '_authenticated',
    component: Outlet,
  })

  const staff = createRoute({
    getParentRoute: () => authenticated,
    id: '_staff',
    beforeLoad: () => ({ session: { user: { id: userId } } }),
    component: Outlet,
  })

  const page = createRoute({
    getParentRoute: () => staff,
    path: 'content/written-questions/$questionId',
    component: Editor,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([authenticated.addChildren([staff.addChildren([page])])]),
    history: createMemoryHistory({ initialEntries: [`/content/written-questions/${questionId}`] }),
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

const bodyField = () => container.querySelector<HTMLTextAreaElement>('textarea[name="body"]')!

const answerField = (number: number) =>
  container.querySelector<HTMLTextAreaElement>(`textarea[aria-label="Odpowiedź ${number}"]`)!

const type = async (field: HTMLTextAreaElement, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(field, value)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const button = (name: string) =>
  [...container.querySelectorAll('button')].find(element => element.textContent === name)

const press = async (name: string) => {
  const element = button(name)
  expect(element).toBeTruthy()
  await act(async () => element?.click())
}

test('a newer draft replaces the unsaved fields only when asked', async () => {
  await render()
  await type(bodyField(), 'Moja niezapisana treść')

  await act(async () => receive(revision(2, 'Treść druga')))

  expect(bodyField().value).toBe('Moja niezapisana treść')

  await press('Wczytaj najnowszą')

  expect(bodyField().value).toBe('Treść druga')
  expect(button('Wczytaj najnowszą')).toBeUndefined()
})

test('saving over a newer draft states the version the editor started from', async () => {
  await render()
  await act(async () => receive(revision(2, 'Treść druga')))

  await press('Zapisz wersję roboczą')

  await vi.waitFor(() => expect(api).toHaveBeenCalledOnce())

  expect(await sentPayload()).toMatchObject({
    version: 1,
    body: 'Treść pierwsza',
    answers: [
      { text: 'Pierwsza', isCorrect: true },
      { text: 'Druga', isCorrect: false },
      { text: 'Trzecia', isCorrect: false },
    ],
    explanation: { version: 1, doc: { type: 'doc', content: [{ type: 'paragraph' }] } },
  })
})

test('answers that read the same are not saved', async () => {
  await render()
  await type(answerField(2), ' Pierwsza ')

  await press('Zapisz wersję roboczą')

  expect(container.textContent).toContain('Odpowiedzi muszą się różnić.')
  expect(api).not.toHaveBeenCalled()
})
