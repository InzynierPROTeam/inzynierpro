import { describe, expect, it } from '@effect/vitest'
import { ExamAccessScope, ExamPart } from '@inzpro/domain/modules/preparation/exam-access'

import * as PathAccessPolicy from './PathAccessPolicy.js'

describe('PathAccessPolicy', () => {
  it.each([
    { scope: 'written', archived: false, access: {}, allowed: true },
    { scope: 'written', archived: false, access: { part: 'written' }, allowed: true },
    { scope: 'written', archived: false, access: { part: 'oral' }, allowed: false },
    { scope: 'oral', archived: false, access: { part: 'written' }, allowed: false },
    { scope: 'both', archived: false, access: { part: 'oral' }, allowed: true },
    { scope: 'both', archived: true, access: {}, allowed: false },
    { scope: 'both', archived: true, access: { includeArchived: true }, allowed: true },
    {
      scope: 'oral',
      archived: true,
      access: { includeArchived: true, part: 'written' },
      allowed: false,
    },
  ] as const)(
    'scope $scope, archived $archived, $access: $allowed',
    ({ scope, archived, access, allowed }) => {
      expect(PathAccessPolicy.allowsPathAccess({ accessScope: scope, archived }, access)).toBe(
        allowed,
      )
    },
  )

  it.prop(
    'keeps an archived path closed unless archived paths are asked for',
    [ExamAccessScope, ExamPart],
    ([accessScope, part]) => {
      expect(PathAccessPolicy.allowsPathAccess({ accessScope, archived: true }, { part })).toBe(
        false,
      )
    },
  )
})
