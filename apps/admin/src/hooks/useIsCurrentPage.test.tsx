// @vitest-environment jsdom
import { DataTableLabelsContext } from '@inzpro/ui/components/data-table/context'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  getRouteApi,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { CatalogueSearchInput } from '~admin/features/content/components/CatalogueSearchInput'
import { TeamSearchInput } from '~admin/features/team/components/TeamSearchInput'
import { QuestionsSearchInput } from '~admin/features/writtenContent/components/QuestionsSearchInput'
import { dataTableLabels } from '~admin/utils/data-table-labels'

const searchDelayMilliseconds = 300

let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
  root = createRoot(document.body.appendChild(document.createElement('div')))
})

afterEach(async () => {
  await act(async () => root.unmount())
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const CatalogueSearch = () => {
  const navigate = catalogueRouteApi.useNavigate()

  return (
    <CatalogueSearchInput
      search=""
      onSearch={search => void navigate({ search: { search }, replace: true })}
    />
  )
}

const catalogueRouteApi = getRouteApi('/_authenticated/_staff/content/oral-questions/')

const render = async (path: string, component: React.FC) => {
  const rootRoute = createRootRoute({ component: Outlet })
  const authenticated = createRoute({ getParentRoute: () => rootRoute, id: '_authenticated' })
  const staff = createRoute({ getParentRoute: () => authenticated, id: '_staff' })
  const page = createRoute({ getParentRoute: () => staff, path, component })

  const elsewhere = createRoute({
    getParentRoute: () => staff,
    path: '/elsewhere',
    loader: () => new Promise<never>(() => {}),
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      authenticated.addChildren([staff.addChildren([page, elsewhere])]),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })

  await router.load()
  await act(async () =>
    root.render(
      <DataTableLabelsContext
        value={dataTableLabels({ table: '', search: '', empty: '', total: String })}
      >
        <RouterProvider router={router} />
      </DataTableLabelsContext>,
    ),
  )

  return router
}

const type = async (value: string) => {
  const field = document.querySelector('input')!

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, value)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const searches = [
  ['the team', '/team/', TeamSearchInput],
  ['written questions', '/content/written-questions/', QuestionsSearchInput],
  ['a catalogue', '/content/oral-questions/', CatalogueSearch],
] as const

test.each(searches)('searching %s puts the text in the address', async (_, path, component) => {
  const router = await render(path, component)

  vi.useFakeTimers()
  await type('jan')
  await act(() => vi.advanceTimersByTimeAsync(searchDelayMilliseconds))

  expect(router.latestLocation.search).toMatchObject({ search: 'jan' })

  await type('jan k')
  await act(() => vi.advanceTimersByTimeAsync(searchDelayMilliseconds))

  expect(router.latestLocation.search).toMatchObject({ search: 'jan k' })
})

test.each(searches)(
  'a search of %s does not take back a user who is already leaving',
  async (_, path, component) => {
    const router = await render(path, component)

    vi.useFakeTimers()
    await type('jan')
    await act(async () => {
      router.history.push('/elsewhere')
    })
    await act(() => vi.advanceTimersByTimeAsync(searchDelayMilliseconds))

    expect(router.latestLocation.pathname).toBe('/elsewhere')
  },
)
