import { describe, expect, it } from '@effect/vitest'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { DateTime } from 'effect'

import * as ExamSessionRequestMapper from './ExamSessionRequestMapper.js'

const at = '2031-05-23T07:00:00.000Z'

describe('ExamSessionRequestMapper', () => {
  it('reads the session dates as moments', () => {
    const entry = ExamSessionRequestMapper.examSessionEntry({
      name: 'Sesja',
      writtenAt: UtcIsoDateTime.make(at),
      isConfirmed: true,
      oralPlanningAt: UtcIsoDateTime.make(at),
      selectionClosesAt: UtcIsoDateTime.make(at),
      published: true,
      sourceUrl: 'https://example.org',
    })

    expect(entry.writtenAt).toEqual(DateTime.makeUnsafe(at))
    expect(entry.oralPlanningAt).toEqual(DateTime.makeUnsafe(at))
  })
})
