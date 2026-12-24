import { expect, test } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { DateTime } from 'effect'

import * as RankingPolicy from './RankingPolicy.js'
import { RankingScope } from './RankingPolicy.js'

const periodOf = (period: Parameters<typeof RankingScope.Period>[0]['period'], now: DateTime.Utc) =>
  RankingPolicy.rankingXpPeriod(RankingScope.Period({ period }), now)

test.each([
  {
    now: '2026-11-13T12:00:00Z',
    thisWeek: '2026-11-09',
    lastWeek: '2026-11-02',
    thisMonth: '2026-11-01',
    lastMonth: '2026-10-01',
  },
  {
    now: '2026-03-29T22:30:00Z',
    thisWeek: '2026-03-30',
    lastWeek: '2026-03-23',
    thisMonth: '2026-03-01',
    lastMonth: '2026-02-01',
  },
  {
    now: '2026-10-25T23:30:00Z',
    thisWeek: '2026-10-26',
    lastWeek: '2026-10-19',
    thisMonth: '2026-10-01',
    lastMonth: '2026-09-01',
  },
  {
    now: '2026-12-31T23:00:00Z',
    thisWeek: '2026-12-28',
    lastWeek: '2026-12-21',
    thisMonth: '2027-01-01',
    lastMonth: '2026-12-01',
  },
])(
  'rankings at $now read the Warsaw week and month and the ones before',
  ({ now, thisWeek, lastWeek, thisMonth, lastMonth }) => {
    const at = DateTime.makeUnsafe(now)

    expect(periodOf('this_week', at)).toEqual({ kind: 'week', key: thisWeek })
    expect(periodOf('last_week', at)).toEqual({ kind: 'week', key: lastWeek })
    expect(periodOf('this_month', at)).toEqual({ kind: 'month', key: thisMonth })
    expect(periodOf('last_month', at)).toEqual({ kind: 'month', key: lastMonth })
    expect(periodOf('all_time', at)).toEqual({ kind: 'all_time', key: 'all' })
  },
)

test('the ranking of an exam session reads the totals of that session', () => {
  const examSessionId = ExamSessionId.make('90000000-0000-7000-8000-000000000002')

  expect(
    RankingPolicy.rankingXpPeriod(
      RankingScope.ExamSession({ examSessionId }),
      DateTime.makeUnsafe('2026-11-13T12:00:00Z'),
    ),
  ).toEqual({ kind: 'exam_session', key: examSessionId })
})
