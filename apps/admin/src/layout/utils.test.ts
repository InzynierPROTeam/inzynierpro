import { teamManagePermission, type UserAccess } from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import { House } from 'lucide-react'
import { describe, expect, test } from 'vitest'

import { visibleSections, type NavigationSection } from './utils'

const start: NavigationSection = { to: '/', label: () => 'Start', icon: House }

const restricted: NavigationSection = { ...start, permission: teamManagePermission }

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

test('only content editors see the content section', () => {
  expect(visibleSections({ role: staffRole, permissions: [] }).map(s => s.to)).not.toContain(
    '/content/written-questions',
  )
  expect(
    visibleSections({ role: staffRole, permissions: ['content:edit'] }).map(s => s.to),
  ).toContain('/content/written-questions')
})
