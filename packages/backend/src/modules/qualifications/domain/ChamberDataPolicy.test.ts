import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime } from 'effect'

import type { UpcomingSession } from './ChamberData.js'
import * as ChamberDataPolicy from './ChamberDataPolicy.js'

const at = (value: string) => DateTime.makeUnsafe(value)
const now = at('2027-03-01T00:00:00.000Z')
const chamberId = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')

const contacts = (oldestCheckedAt: string) => ({
  chamberType: 'district_chamber' as const,
  chamberId: Uuid.make('51000000-0000-7000-8000-000000000001'),
  shortName: 'MOIIB',
  oldestCheckedAt: at(oldestCheckedAt),
})

const session = (values: Partial<UpcomingSession> = {}): UpcomingSession => ({
  examSessionId: ExamSessionId.make('60000000-0000-7000-8000-000000000001'),
  generalChamberId: chamberId,
  shortName: 'PIIB',
  writtenAt: at('2027-03-31T00:00:00.000Z'),
  isConfirmed: true,
  stageDates: 2,
  unconfirmedStageDates: 0,
  ...values,
})

const reasons = (facts: Parameters<typeof ChamberDataPolicy.chamberDataProblems>[0]) =>
  ChamberDataPolicy.chamberDataProblems(facts, now).map(problem => problem.reason)

describe('chamberDataProblems', () => {
  it('reports contacts not checked for 180 days', () => {
    const due = DateTime.formatIso(DateTime.subtract(now, { days: 180 }))
    const late = DateTime.formatIso(DateTime.subtract(now, { days: 181 }))

    expect(reasons({ contacts: [contacts(due)], sessions: [] })).toEqual([])
    expect(reasons({ contacts: [contacts(late)], sessions: [] })).toEqual(['stale_contacts'])
  })

  it.each([
    { name: 'an unconfirmed written date', values: { isConfirmed: false } },
    { name: 'an unconfirmed stage date', values: { unconfirmedStageDates: 1 } },
  ])('reports $name 30 days before the next session', ({ values }) => {
    expect(reasons({ contacts: [], sessions: [session(values)] })).toEqual(['unconfirmed_dates'])
    expect(
      reasons({
        contacts: [],
        sessions: [session({ ...values, writtenAt: at('2027-04-01T00:00:00.000Z') })],
      }),
    ).toEqual([])
  })

  it('looks at confirmation of the next session only', () => {
    const later = session({ writtenAt: at('2027-03-20T00:00:00.000Z'), isConfirmed: false })

    expect(reasons({ contacts: [], sessions: [later, session()] })).toEqual(['unconfirmed_dates'])
    expect(
      reasons({
        contacts: [],
        sessions: [session({ writtenAt: at('2027-03-10T00:00:00.000Z') }), later],
      }),
    ).toEqual([])
  })

  it('reports an upcoming session without stage dates once per chamber', () => {
    const undated = session({ writtenAt: at('2028-01-01T00:00:00.000Z'), stageDates: 0 })

    expect(reasons({ contacts: [], sessions: [undated, undated] })).toEqual(['missing_stage_dates'])
  })

  it('ignores a session that has been held', () => {
    const held = session({ writtenAt: at('2027-02-01T00:00:00.000Z'), stageDates: 0 })

    expect(reasons({ contacts: [], sessions: [held] })).toEqual([])
  })
})
