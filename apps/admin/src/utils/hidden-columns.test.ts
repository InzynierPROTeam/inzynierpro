import { describe, expect, test } from 'vitest'

import { formatHiddenColumns, parseHiddenColumns } from './hidden-columns'

const hideable = ['email', 'role']

describe('hidden columns in the address', () => {
  test.each([
    { hidden: undefined, columns: [] },
    { hidden: '', columns: [] },
    { hidden: 'role', columns: ['role'] },
    { hidden: 'role,email', columns: ['email', 'role'] },
    { hidden: 'name,unknown,email', columns: ['email'] },
  ])('reads $hidden as the hideable columns it names', ({ hidden, columns }) => {
    expect(parseHiddenColumns(hidden, hideable)).toEqual(columns)
  })

  test('leaves the address alone when nothing is hidden', () => {
    expect(formatHiddenColumns([])).toBeUndefined()
    expect(formatHiddenColumns(['email', 'role'])).toBe('email,role')
  })
})
