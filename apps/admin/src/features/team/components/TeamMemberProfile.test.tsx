// @vitest-environment jsdom
import { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { teamManagePermission, type Permission } from '@inzpro/domain/common/permission'
import {
  adminRole,
  staffRole,
  userRole,
  type TeamRole,
  type UserRole,
} from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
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
import React, { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { TeamMemberProfile } from './TeamMemberProfile'

const userId = UserId.make('10000000-0000-4000-8000-000000000001')

const member = (access: { role: UserRole; permissions?: ReadonlyArray<Permission> }) =>
  Schema.decodeSync(TeamMember)({
    userId,
    name: 'Anna Nowak',
    email: 'anna@example.com',
    image: null,
    permissions: [],
    ...access,
  })

let root: Root
let container: HTMLDivElement
let queryClient: QueryClient

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', () => undefined)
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
})

const render = async (component: () => React.ReactNode, viewerRole: TeamRole = staffRole) => {
  const rootRoute = createRootRoute({ component: Outlet })

  const authenticated = createRoute({
    getParentRoute: () => rootRoute,
    id: '_authenticated',
    component: Outlet,
  })

  const staff = createRoute({
    getParentRoute: () => authenticated,
    id: '_staff',
    beforeLoad: () => ({
      session: { user: { id: userId }, role: viewerRole, permissions: [teamManagePermission] },
    }),
    component: Outlet,
  })

  const index = createRoute({ getParentRoute: () => staff, path: '/', component })

  const router = createRouter({
    routeTree: rootRoute.addChildren([authenticated.addChildren([staff.addChildren([index])])]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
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

const click = async (element: Element | null | undefined) => {
  expect(element).toBeTruthy()
  await act(async () => element?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
}

const menuItems = (name: string) =>
  [...document.body.querySelectorAll('[role="menuitem"]')].filter(
    item => item.textContent?.trim() === name,
  )

const menuTrigger = () => document.body.querySelector('button[aria-label="Akcje: Anna Nowak"]')

const openEditAccess = async () => {
  await click(menuTrigger())
  await click(menuItems('Zmień dostęp')[0])
}

const dialog = () => document.body.querySelector('[role="dialog"]')

const openEditDialog = async (viewerRole: TeamRole) => {
  await render(() => <TeamMemberProfile member={member({ role: staffRole })} />, viewerRole)
  await openEditAccess()
}

const radio = (label: string) =>
  [...(dialog()?.querySelectorAll('label') ?? [])].find(element => element.textContent === label)

test.each<{ viewer: TeamRole; target: UserRole; changes: number }>([
  { viewer: staffRole, target: staffRole, changes: 1 },
  { viewer: staffRole, target: adminRole, changes: 0 },
  { viewer: adminRole, target: adminRole, changes: 1 },
  { viewer: adminRole, target: userRole, changes: 0 },
])('$viewer is offered changes to $target: $changes', async ({ viewer, target, changes }) => {
  await render(() => <TeamMemberProfile member={member({ role: target })} />, viewer)

  if (changes === 0) {
    expect(menuTrigger()).toBeNull()

    return
  }

  await click(menuTrigger())

  expect(menuItems('Zmień dostęp')).toHaveLength(changes)
  expect(menuItems('Usuń z zespołu')).toHaveLength(changes)
})

test('a person who lost access is described as such', async () => {
  await render(() => <TeamMemberProfile member={member({ role: userRole })} />)

  expect(document.body.textContent).toContain('Ta osoba nie ma już dostępu do panelu.')
})

test('the change dialog starts from the permissions the member has', async () => {
  await render(() => (
    <TeamMemberProfile member={member({ role: staffRole, permissions: [teamManagePermission] })} />
  ))

  await openEditAccess()

  expect(dialog()?.querySelector('[role="checkbox"][aria-checked="true"]')).toBeTruthy()
})

test('only an admin can offer the admin role', async () => {
  await openEditDialog(staffRole)

  expect(radio('Administrator')).toBeUndefined()
})

test('choosing the admin role leaves no permissions to pick', async () => {
  await openEditDialog(adminRole)

  expect(dialog()?.querySelector('[role="checkbox"]')).toBeTruthy()

  await click(radio('Administrator'))

  expect(dialog()?.querySelector('[role="checkbox"]')).toBeNull()
  expect(dialog()?.textContent).toContain('Administrator ma wszystkie uprawnienia.')
})
