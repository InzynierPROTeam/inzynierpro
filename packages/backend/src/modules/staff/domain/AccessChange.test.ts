import { describe, expect, it } from '@effect/vitest'
import {
  contentEditPermission,
  noTeamAccess,
  Permission,
  teamManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { adminRole, staffRole, UserRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Option, Schema } from 'effect'

import { AccessActor, accessAuthor, accessChanges, isPermission } from './AccessChange.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')

const Access = Schema.Struct({ role: UserRole, permissions: Schema.Array(Permission) })

const manager: UserAccess = { role: staffRole, permissions: [teamManagePermission] }

describe('AccessChange', () => {
  it.each<{
    change: string
    current: UserAccess
    next: UserAccess
    changes: Array<string>
  }>([
    {
      change: 'joining with a permission',
      current: noTeamAccess,
      next: manager,
      changes: ['added staff', 'added team:manage'],
    },
    {
      change: 'swapping permissions',
      current: manager,
      next: { role: staffRole, permissions: [contentEditPermission] },
      changes: ['removed team:manage', 'added content:edit'],
    },
    {
      change: 'becoming an admin, which drops single permissions',
      current: manager,
      next: { role: adminRole, permissions: [teamManagePermission] },
      changes: ['removed staff', 'added admin', 'removed team:manage'],
    },
    {
      change: 'leaving the team',
      current: manager,
      next: noTeamAccess,
      changes: ['removed staff', 'removed team:manage'],
    },
  ])('lists the items added and removed by $change', ({ current, next, changes }) => {
    expect(accessChanges(current, next).map(({ item, change }) => `${change} ${item}`)).toEqual(
      changes,
    )
  })

  it.prop('finds nothing to change between equal access', [Access], ([access]) => {
    expect(accessChanges(access, access)).toEqual([])
  })

  it.prop('reverses every change on the way back', [Access, Access], ([before, after]) => {
    const forward = accessChanges(before, after)
    const back = accessChanges(after, before)

    expect(back.map(({ item }) => item)).toEqual(forward.map(({ item }) => item))
    expect(back.every(({ change }, index) => change !== forward[index]?.change)).toBe(true)
  })

  it('names the author of a change', () => {
    expect(accessAuthor(AccessActor.Account({ userId }))).toEqual({
      actorKind: 'account',
      actorUserId: Option.some(userId),
    })
    expect(accessAuthor(AccessActor.Bootstrap())).toEqual({
      actorKind: 'bootstrap',
      actorUserId: Option.none(),
    })
    expect(accessAuthor(AccessActor.Seed())).toEqual({
      actorKind: 'seed',
      actorUserId: Option.none(),
    })
  })

  it('tells a permission from a role', () => {
    expect(isPermission(teamManagePermission)).toBe(true)
    expect(isPermission(adminRole)).toBe(false)
  })
})
