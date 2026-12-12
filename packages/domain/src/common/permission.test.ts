import { describe, expect, test } from 'vitest'

import { allPermissions, hasPermission, noTeamAccess } from './permission.js'
import { adminRole, staffRole, userRole } from './role.js'

describe.each(allPermissions)('%s', permission => {
  test('is held by an admin without being listed', () => {
    expect(hasPermission({ role: adminRole, permissions: [] }, permission)).toBe(true)
  })

  test('is held by staff only when listed', () => {
    expect(hasPermission({ role: staffRole, permissions: [permission] }, permission)).toBe(true)
    expect(hasPermission({ role: staffRole, permissions: [] }, permission)).toBe(false)
  })

  test('is never held by a user', () => {
    expect(hasPermission({ role: userRole, permissions: [permission] }, permission)).toBe(false)
    expect(hasPermission(noTeamAccess, permission)).toBe(false)
  })
})
