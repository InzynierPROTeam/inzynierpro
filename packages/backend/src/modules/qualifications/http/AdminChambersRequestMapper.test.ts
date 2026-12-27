import { describe, expect, it } from '@effect/vitest'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { piibOpolskaDistrictChamberCode } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { DateTime } from 'effect'

import * as AdminChambersRequestMapper from './AdminChambersRequestMapper.js'

const at = '2031-05-23T07:00:00.000Z'

describe('AdminChambersRequestMapper', () => {
  it('reads the session dates as moments', () => {
    const entry = AdminChambersRequestMapper.examSessionEntry({
      name: 'Sesja',
      writtenAt: UtcIsoDateTime.make(at),
      isConfirmed: true,
      oralPlanningAt: UtcIsoDateTime.make(at),
      selectionClosesAt: UtcIsoDateTime.make(at),
      published: true,
      sourceUrl: 'https://example.org',
    })

    expect(entry.writtenAt).toEqual(DateTime.makeUnsafe(at))
    expect(entry.selectionClosesAt).toEqual(DateTime.makeUnsafe(at))
  })

  it('separates the code from what can be edited later', () => {
    const entry = {
      name: 'Izba',
      shortName: 'Izba',
      sortOrder: 1,
      published: true,
      sourceUrl: 'https://example.org',
    }

    expect(
      AdminChambersRequestMapper.newDistrictChamber({
        ...entry,
        code: piibOpolskaDistrictChamberCode,
      }),
    ).toEqual({
      code: piibOpolskaDistrictChamberCode,
      entry,
    })
  })
})
