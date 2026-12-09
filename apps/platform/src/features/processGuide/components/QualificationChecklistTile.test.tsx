// @vitest-environment jsdom
import { ChecklistNotCurrent } from '@inzpro/api-contracts/modules/qualification-process/errors'
import { QualificationChecklist } from '@inzpro/api-contracts/modules/qualification-process/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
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
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { QualificationChecklistTile } from './QualificationChecklistTile'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')
const pathId = QualificationPathId.make('10000000-0000-4000-8000-000000000002')

const checklist = (id: string, tickedAt: string | null): typeof QualificationChecklist.Encoded => ({
  id,
  examSession: {
    id: '90000000-0000-4000-8000-000000000001',
    name: 'Sesja wiosenna 2027',
    writtenAt: '2027-05-20T22:00:00.000Z',
    isConfirmed: true,
  },
  createdAt: '2026-11-25T10:00:00.000Z',
  entries: [
    {
      id: '58000000-0000-4000-8000-000000000101',
      text: 'Zarejestruj się w Portalu PIIB',
      stageId: null,
      carriesOver: true,
      tickedAt,
    },
    {
      id: '58000000-0000-4000-8000-000000000102',
      text: 'Złóż wniosek',
      stageId: null,
      carriesOver: false,
      tickedAt: null,
    },
  ],
})

const currentId = '58000000-0000-4000-8000-000000000001'
const nextId = '58000000-0000-4000-8000-000000000002'

let respond: (url: string, method: string) => Response
let requests: Array<string>
let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  requests = []
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input)
    const method = input instanceof Request ? input.method : (init?.method ?? 'GET')
    requests.push(`${method} ${new URL(url).pathname}`)

    return Promise.resolve(respond(url, method))
  })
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

const renderTile = async () => {
  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({ selectedPath: { id: pathId }, session: { user: { id: userId } } }),
  })

  const page = createRoute({
    getParentRoute: () => onboarded,
    path: 'twoja-sesja',
    component: QualificationChecklistTile,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([page])])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/twoja-sesja'] }),
  })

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

const openChecklist = async () => {
  const trigger = [...container.querySelectorAll('button')].find(button =>
    button.textContent?.includes('Twoja lista formalności'),
  )

  await act(async () => trigger?.click())
}

const checkbox = (name: string) => {
  const element = [...document.querySelectorAll('[role="checkbox"]')].find(
    candidate =>
      document.getElementById(candidate.getAttribute('aria-labelledby') ?? '')?.textContent ===
      name,
  )

  if (!(element instanceof HTMLElement)) {
    throw new Error(`Missing checkbox: ${name}`)
  }

  return element
}

test('the tile shows the progress and the first unticked item as the next step', async () => {
  respond = () => Response.json(checklist(currentId, '2026-11-26T10:00:00.000Z'))
  await renderTile()
  await act(async () => {
    await vi.waitFor(() => expect(container.textContent).toContain('1/2, następny krok:'))
  })

  expect(container.textContent).toContain('Złóż wniosek')
})

test('the tile reports a finished checklist instead of a next step', async () => {
  respond = () =>
    Response.json({
      ...checklist(currentId, '2026-11-26T10:00:00.000Z'),
      entries: checklist(currentId, '2026-11-26T10:00:00.000Z').entries.map(entry => ({
        ...entry,
        tickedAt: '2026-11-26T10:00:00.000Z',
      })),
    })
  await renderTile()
  await act(async () => {
    await vi.waitFor(() =>
      expect(container.textContent).toContain('Wszystkie formalności zrobione'),
    )
  })

  expect(container.textContent).not.toContain('następny krok')
})

test('ticking an item records it and updates the progress', async () => {
  respond = (_url, method) =>
    Response.json(
      method === 'PUT'
        ? checklist(currentId, '2026-11-26T10:00:00.000Z')
        : checklist(currentId, null),
    )
  await renderTile()
  await openChecklist()
  await act(async () => {
    await vi.waitFor(() => expect(document.body.textContent).toContain('Zrobione: 0 z 2'))
  })

  await act(async () => checkbox('Zarejestruj się w Portalu PIIB').click())

  await act(async () => {
    await vi.waitFor(() => expect(document.body.textContent).toContain('Zrobione: 1 z 2'))
  })
  expect(checkbox('Zarejestruj się w Portalu PIIB').getAttribute('aria-checked')).toBe('true')
  expect(requests).toContain(
    `PUT /api/v1/qualification-process/paths/${pathId}/checklists/${currentId}/items/58000000-0000-4000-8000-000000000101/tick`,
  )
})

test('a checklist from an earlier session reloads the current one and explains why', async () => {
  let opened = 0
  respond = (_url, method) => {
    if (method === 'PUT') {
      return Response.json(
        Schema.encodeSync(ChecklistNotCurrent)(
          new ChecklistNotCurrent({ type: 'checklist_not_current', message: 'Not current' }),
        ),
        { status: 409 },
      )
    }

    opened += 1

    return Response.json(
      opened === 1 ? checklist(currentId, null) : checklist(nextId, '2026-11-26T10:00:00.000Z'),
    )
  }

  await renderTile()
  await openChecklist()
  await act(async () => {
    await vi.waitFor(() => expect(document.body.textContent).toContain('Zrobione: 0 z 2'))
  })

  await act(async () => checkbox('Zarejestruj się w Portalu PIIB').click())

  await act(async () => {
    await vi.waitFor(() => expect(document.body.textContent).toContain('Zrobione: 1 z 2'))
  })
  expect(document.body.textContent).toContain(
    'Twoja sesja egzaminacyjna się zmieniła. Pokazujemy aktualną listę.',
  )
})
