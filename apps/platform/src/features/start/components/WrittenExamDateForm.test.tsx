// @vitest-environment jsdom
import { InvalidPathConfiguration } from '@inzpro/api-contracts/modules/preparation/errors'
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
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'

import { WrittenExamDateDialog } from './WrittenExamDateDialog'

it('clears a selected session when the server reports it is no longer available', async () => {
  const userId = UserId.make('10000000-0000-4000-8000-000000000001')
  const pathId = QualificationPathId.make('10000000-0000-4000-8000-000000000002')
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  let rejected = false

  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init)

    if (request.method === 'POST') {
      rejected = true

      return Response.json(
        Schema.encodeSync(InvalidPathConfiguration)(
          new InvalidPathConfiguration({
            type: 'invalid_path_configuration',
            message: 'Session is no longer available.',
          }),
        ),
        { status: 400 },
      )
    }

    return Response.json({
      data: rejected
        ? []
        : [
            {
              id: '90000000-0000-4000-8000-000000000003',
              name: 'Sesja Jesienna',
              writtenAt: '2027-11-18T23:00:00.000Z',
              isConfirmed: true,
            },
          ],
      meta: { hasMore: false },
    })
  })

  const rootRoute = createRootRoute({ component: Outlet })
  const app = createRoute({ getParentRoute: () => rootRoute, id: '(app)' })
  const authenticated = createRoute({ getParentRoute: () => app, id: '_authenticated' })

  const onboarded = createRoute({
    getParentRoute: () => authenticated,
    id: '_onboarded',
    beforeLoad: () => ({
      selectedPath: {
        id: pathId,
        goal: {
          version: 1,
          examSessionId: '90000000-0000-4000-8000-000000000001',
          oralExamDate: null,
        },
      },
      session: { user: { id: userId } },
    }),
  })

  const page = createRoute({
    getParentRoute: () => onboarded,
    path: 'twoja-sesja',
    component: () => <WrittenExamDateDialog trigger={<button type="button">Zmień</button>} />,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      app.addChildren([authenticated.addChildren([onboarded.addChildren([page])])]),
    ]),
    history: createMemoryHistory({ initialEntries: ['/twoja-sesja'] }),
  })

  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)

  const button = (label: string) => {
    const element = [...document.querySelectorAll('button')].find(
      item => item.textContent === label,
    )

    if (element === undefined) {
      throw new Error(`Missing button: ${label}`)
    }

    return element
  }

  try {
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
    await act(async () => button('Zmień').click())
    expect(button('Zapisz termin').disabled).toBe(true)

    const select = await vi.waitFor(() => {
      const element = document.querySelector<HTMLElement>('[role="combobox"]')

      if (element === null) {
        throw new Error('Missing exam session select')
      }

      return element
    })

    await act(async () => select.click())
    const option = document.querySelector<HTMLElement>('[role="option"]')
    expect(option?.textContent).toContain('Sesja Jesienna')
    await act(async () => option?.click())
    expect(button('Zapisz termin').disabled).toBe(false)
    await act(async () => button('Zapisz termin').click())
    await act(async () => {
      await vi.waitFor(() =>
        expect(document.body.textContent).toContain('Wybrana sesja jest już niedostępna.'),
      )
    })
    expect(button('Zapisz termin').disabled).toBe(true)
  } finally {
    await act(async () => root.unmount())
    queryClient.clear()
    container.remove()
    vi.unstubAllGlobals()
  }
})
