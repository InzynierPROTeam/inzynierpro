import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { formatWarsawIsoDate, warsawMonthStartOf, warsawWeekStartOf } from '@inzpro/utils/date'
import { Array as Arr, DateTime, Order } from 'effect'

import {
  allTimeXpPeriod,
  examSessionXp,
  monthlyXp,
  weeklyXp,
  type XpAward,
  type XpPeriod,
  type XpPeriodAmount,
} from './LearningXpModel.js'

export const xpStudyDate = (at: DateTime.Utc) => formatWarsawIsoDate(at)

export const weeklyXpPeriodOf = (at: DateTime.DateTime): XpPeriod => ({
  kind: weeklyXp,
  key: formatWarsawIsoDate(warsawWeekStartOf(at)),
})

export const previousWeeklyXpPeriodOf = (at: DateTime.DateTime) =>
  weeklyXpPeriodOf(DateTime.subtract(warsawWeekStartOf(at), { days: 1 }))

export const monthlyXpPeriodOf = (at: DateTime.DateTime): XpPeriod => ({
  kind: monthlyXp,
  key: formatWarsawIsoDate(warsawMonthStartOf(at)),
})

export const previousMonthlyXpPeriodOf = (at: DateTime.DateTime) =>
  monthlyXpPeriodOf(DateTime.subtract(warsawMonthStartOf(at), { days: 1 }))

export const examSessionXpPeriodOf = (examSessionId: ExamSessionId): XpPeriod => ({
  kind: examSessionXp,
  key: examSessionId,
})

export const xpPeriodsOf = (
  award: Pick<XpAward, 'awardedAt' | 'examSessionId'>,
): ReadonlyArray<XpPeriod> => [
  weeklyXpPeriodOf(award.awardedAt),
  monthlyXpPeriodOf(award.awardedAt),
  examSessionXpPeriodOf(award.examSessionId),
  allTimeXpPeriod,
]

export const xpPeriodTotalsOf = (
  awards: ReadonlyArray<Pick<XpAward, 'amount' | 'awardedAt' | 'examSessionId'>>,
): ReadonlyArray<XpPeriodAmount> => {
  const totals = new Map<string, XpPeriodAmount>()

  for (const award of awards) {
    for (const period of xpPeriodsOf(award)) {
      const id = `${period.kind}:${period.key}`

      totals.set(id, {
        ...period,
        total: LearningXp.make((totals.get(id)?.total ?? 0) + award.amount),
      })
    }
  }

  return Arr.sortWith([...totals.values()], ({ kind, key }) => `${kind}:${key}`, Order.String)
}
