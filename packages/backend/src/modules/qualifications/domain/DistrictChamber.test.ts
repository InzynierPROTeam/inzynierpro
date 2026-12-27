import { describe, expect, it } from '@effect/vitest'
import { piibWarminskoMazurskaDistrictChamberCode } from '@inzpro/domain/modules/exam-calendar/district-chamber'

import { generalChamberCodeOf } from './DistrictChamber.js'

describe('district chamber codes', () => {
  it('name their general chamber first', () => {
    expect(generalChamberCodeOf(piibWarminskoMazurskaDistrictChamberCode)).toBe('piib')
  })
})
