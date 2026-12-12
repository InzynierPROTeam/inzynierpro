import { trackBackNavigation } from '@inzpro/react-utils/back-navigation'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act } from 'react'
import { expect, test } from 'vitest'
import { render } from '~ui/test/render.js'

import { BackLink } from './back-link.js'

const localizedPrefix = '/panel'

const start = async () => {
  const rootRoute = createRootRoute({ component: Outlet })

  const teamRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/team',
    staticData: { backLabel: () => 'Zespół' },
    component: () => null,
  })

  const memberRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/member',
    component: () => (
      <BackLink
        fallback={{ to: '/team' }}
        fallbackLabel="Wróć"
      />
    ),
  })

  const history = createMemoryHistory({ initialEntries: [`${localizedPrefix}/member`] })

  const router = createRouter({
    routeTree: rootRoute.addChildren([teamRoute, memberRoute]),
    history,
    rewrite: {
      input: ({ url }) => {
        url.pathname = url.pathname.replace(localizedPrefix, '')

        return url
      },
      output: ({ url }) => {
        url.pathname = `${localizedPrefix}${url.pathname}`

        return url
      },
    },
  })

  trackBackNavigation(history)
  const container = await render(<RouterProvider router={router} />)
  await act(() => router.load())

  return { history, router, link: () => container.querySelector('a') }
}

test('names the page it leads back to, also behind a rewritten address', async () => {
  const { history, router, link } = await start()

  expect(link()?.textContent).toBe(' Zespół')
  expect(link()?.getAttribute('href')).toBe('/panel/team')

  await act(() => router.navigate({ to: '/team' }))
  history.push('/panel/member')
  await act(() => router.load())

  expect(link()?.textContent).toBe(' Zespół')

  await act(async () => link()?.click())

  expect(history.location.pathname).toBe('/panel/team')
  expect(history.location.state.__TSR_index).toBe(1)
})
