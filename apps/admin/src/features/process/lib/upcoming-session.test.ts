import type { ManagedExamSession } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { expect, test } from 'vitest'

import { upcomingSession } from './upcoming-session'

const session = (name: string, writtenAt: string): ManagedExamSession => ({
  id: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
  generalChamberId: GeneralChamberId.make('50000000-0000-7000-8000-000000000001'),
  name,
  writtenAt: UtcIsoDateTime.make(writtenAt),
  isConfirmed: true,
  oralPlanningAt: UtcIsoDateTime.make(writtenAt),
  selectionClosesAt: UtcIsoDateTime.make(writtenAt),
  published: true,
  sourceUrl: 'https://example.org',
  checkedAt: UtcIsoDateTime.make(writtenAt),
})

const sessions = [
  session('autumn', '2027-11-01T08:00:00.000Z'),
  session('spring', '2027-05-01T08:00:00.000Z'),
]

test.each([
  { now: '2027-01-01T00:00:00.000Z', expected: 'spring' },
  { now: '2027-06-01T00:00:00.000Z', expected: 'autumn' },
  { now: '2028-01-01T00:00:00.000Z', expected: 'autumn' },
])('picks $expected on $now', ({ now, expected }) => {
  expect(upcomingSession(sessions, UtcIsoDateTime.make(now))?.name).toBe(expected)
})
