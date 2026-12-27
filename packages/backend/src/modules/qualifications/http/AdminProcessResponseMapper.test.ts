import { describe, expect, it } from '@effect/vitest'
import { DateTime } from 'effect'

import * as process from '../testing/ProcessStubs.js'
import * as AdminProcessResponseMapper from './AdminProcessResponseMapper.js'

const checkedAt = DateTime.makeUnsafe('2027-01-01T00:00:00.000Z')

describe('process responses', () => {
  it('writes absent values as null and dates as ISO', () => {
    const response = AdminProcessResponseMapper.toProcessResponse(
      {
        stages: [
          { ...process.stageEntry, id: process.stageId, code: process.stageCode, checkedAt },
        ],
        dates: [{ ...process.dateEntry, ...process.scope, id: process.dateId, checkedAt }],
        checklistItems: [{ ...process.itemEntry, id: process.itemId, checkedAt }],
      },
      new Map(),
    )

    expect(response.stages).toMatchObject([{ checkedAt: '2027-01-01T00:00:00.000Z' }])
    expect(response.dates).toMatchObject([{ districtChamberId: null, endsAt: null }])
    expect(response.checklistItems).toMatchObject([{ stageId: process.stageId }])
  })
})
