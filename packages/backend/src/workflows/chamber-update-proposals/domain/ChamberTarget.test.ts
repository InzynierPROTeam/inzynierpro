import { describe, expect, it } from '@effect/vitest'

import { chamberTargetOf } from './ChamberTarget.js'

describe('the work target of a chamber', () => {
  it('names the level of the chamber', () => {
    expect(chamberTargetOf('general')).toBe('general_chamber')
    expect(chamberTargetOf('district')).toBe('district_chamber')
  })
})
