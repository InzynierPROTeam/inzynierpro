import {
  contentPermissions,
  contentPublishPermission,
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

test('the content catalogues are hidden without a content permission', () => {
  const links = visibleSections({ role: staffRole, permissions: [] }).map(section => section.to)

  expect(links).not.toContain('/content/written-questions')
  expect(links).not.toContain('/content/oral-questions')
  expect(links).not.toContain('/content/knowledge-checks')
})

test.each(contentPermissions)('%s opens the content catalogues', permission => {
  const links = visibleSections({ role: staffRole, permissions: [permission] }).map(
    section => section.to,
  )

  expect(links).toContain('/content/written-questions')
  expect(links).toContain('/content/oral-questions')
  expect(links).toContain('/content/knowledge-checks')
})

test.each(contentPermissions)(
  'publication access with %s follows the publish grant',
  permission => {
    const links = visibleSections({ role: staffRole, permissions: [permission] }).map(
      section => section.to,
    )

    expect(links.includes('/publication-batches')).toBe(permission === contentPublishPermission)
  },
)
