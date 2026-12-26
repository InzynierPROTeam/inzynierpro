import { describe, expect, it } from '@effect/vitest'

import { advisoryLockKey } from './AdvisoryLock.js'

describe('advisoryLockKey', () => {
  it.each([
    { key: advisoryLockKey('staff-management'), expected: 'staff-management:' },
    { key: advisoryLockKey('eli-identifier', 'DU/2026/1'), expected: 'eli-identifier:DU/2026/1' },
    { key: advisoryLockKey('work-target', 'DU/2026/1'), expected: 'work-target:DU/2026/1' },
  ])('keeps $expected apart from the locks of other scopes and identities', ({ key, expected }) => {
    expect(key).toBe(expected)
  })
})
