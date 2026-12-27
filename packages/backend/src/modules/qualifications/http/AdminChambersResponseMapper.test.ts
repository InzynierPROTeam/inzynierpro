import { describe, expect, it } from '@effect/vitest'
import { ManagedChambers } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime, Schema } from 'effect'

import * as AdminChambersResponseMapper from './AdminChambersResponseMapper.js'

const at = '2031-05-23T07:00:00.000Z'

describe('AdminChambersResponseMapper', () => {
  it('sends the session dates as UTC timestamps', () => {
    const response = AdminChambersResponseMapper.toManagedChambersResponse({
      generalChambers: [],
      districtChambers: [],
      sessions: [
        {
          id: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
          generalChamberId: GeneralChamberId.make('50000000-0000-7000-8000-000000000001'),
          name: 'Sesja',
          writtenAt: DateTime.makeUnsafe(at),
          isConfirmed: false,
          oralPlanningAt: DateTime.makeUnsafe(at),
          selectionClosesAt: DateTime.makeUnsafe(at),
          published: false,
          sourceUrl: 'https://example.org',
          checkedAt: DateTime.makeUnsafe(at),
        },
      ],
    })

    expect(response.sessions[0]).toMatchObject({ writtenAt: at, selectionClosesAt: at })
    expect(Schema.is(ManagedChambers)(response)).toBe(true)
  })
})
