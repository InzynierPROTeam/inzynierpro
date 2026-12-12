import {
  noTeamAccess,
  type UserAccess,
  teamManagePermission,
} from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { describe, expect, test } from 'vitest'

import { accessChanges, endsAdministration, touchesAdmin } from './staff-access.rules.js'

const admin: UserAccess = { role: adminRole, permissions: [] }
const manager: UserAccess = { role: staffRole, permissions: [teamManagePermission] }
const staff: UserAccess = { role: staffRole, permissions: [] }

describe('access changes', () => {
  test('lists the role and permissions a new member gets', () => {
    expect(accessChanges(noTeamAccess, manager)).toEqual([
      { item: 'staff', change: 'added' },
      { item: 'team:manage', change: 'added' },
    ])
  })

  test('swaps the role and drops the permissions of a promoted member', () => {
    expect(accessChanges(manager, admin)).toEqual([
      { item: 'staff', change: 'removed' },
      { item: 'admin', change: 'added' },
      { item: 'team:manage', change: 'removed' },
    ])
  })

  test('lists nothing when nothing changes', () => {
    expect(accessChanges(manager, manager)).toEqual([])
  })

  test('lists everything a removed member loses', () => {
    expect(accessChanges(admin, noTeamAccess)).toEqual([{ item: 'admin', change: 'removed' }])
  })
})

describe('admin rules', () => {
  test.each([
    [admin, staff],
    [staff, admin],
    [admin, noTeamAccess],
  ])('a change from %o to %o touches the admin role', (current, next) => {
    expect(touchesAdmin(current, next)).toBe(true)
  })

  test('a change between staff does not touch the admin role', () => {
    expect(touchesAdmin(staff, manager)).toBe(false)
  })

  test('only losing the admin role ends administration', () => {
    expect(endsAdministration(admin, staff)).toBe(true)
    expect(endsAdministration(admin, admin)).toBe(false)
    expect(endsAdministration(staff, noTeamAccess)).toBe(false)
  })
})
