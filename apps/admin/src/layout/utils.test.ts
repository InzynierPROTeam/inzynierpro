import {
  contentPermissions,
  teamManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { House } from 'lucide-react'
import { describe, expect, test } from 'vitest'

import { visibleSections, type NavigationSection } from './utils'

const start: NavigationSection = { to: '/', label: () => 'Start', icon: House }

const restricted: NavigationSection = { ...start, permissions: [teamManagePermission] }

describe('visible sections', () => {
  test('a section without a permission is visible to every team member', () => {
    expect(visibleSections({ role: staffRole, permissions: [] }, [start])).toEqual([start])
  })

  test.each<{ access: UserAccess; visible: ReadonlyArray<NavigationSection> }>([
    { access: { role: staffRole, permissions: [] }, visible: [] },
    { access: { role: staffRole, permissions: [teamManagePermission] }, visible: [restricted] },
    { access: { role: adminRole, permissions: [] }, visible: [restricted] },
  ])('a restricted section for $access.role with $access.permissions', ({ access, visible }) => {
    expect(visibleSections(access, [restricted])).toEqual(visible)
  })
})

test('only handlers see the submission queue', () => {
  expect(visibleSections({ role: staffRole, permissions: [] }).map(s => s.to)).not.toContain(
    '/work',
  )
  expect(
    visibleSections({ role: staffRole, permissions: ['work_items:handle'] }).map(s => s.to),
  ).toContain('/work')
})

test('the content section is hidden without a content permission', () => {
  expect(visibleSections({ role: staffRole, permissions: [] }).map(s => s.to)).not.toContain(
    '/content/written-questions',
  )
})

test.each(contentPermissions)('%s opens the content section', permission => {
  expect(visibleSections({ role: staffRole, permissions: [permission] }).map(s => s.to)).toContain(
    '/content/written-questions',
  )
})
