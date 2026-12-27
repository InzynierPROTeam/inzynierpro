import { describe, expect, it } from '@effect/vitest'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Option } from 'effect'

import * as process from '../testing/ProcessStubs.js'
import * as AdminProcessRequestMapper from './AdminProcessRequestMapper.js'

const payload = {
  examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
  districtChamberId: null,
  startsAt: UtcIsoDateTime.make('2027-05-01T00:00:00.000Z'),
  endsAt: null,
  isConfirmed: false,
  sourceUrl: 'https://example.org',
}

describe('process requests', () => {
  it('reads a date without a district as shared', () => {
    expect(AdminProcessRequestMapper.stageDateScope(process.stageId, payload)).toEqual({
      stageId: process.stageId,
      examSessionId: payload.examSessionId,
      districtChamberId: Option.none(),
    })
    expect(AdminProcessRequestMapper.stageDateEntry(payload).endsAt).toEqual(Option.none())
  })

  it('reads a checklist item outside any stage', () => {
    const entry = AdminProcessRequestMapper.checklistItemEntry({
      ...process.itemEntry,
      stageId: null,
    })

    expect(entry.stageId).toEqual(Option.none())
  })
})
