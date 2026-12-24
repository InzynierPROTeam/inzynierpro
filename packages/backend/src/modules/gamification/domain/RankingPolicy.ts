import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  allTimeRanking,
  lastMonthRanking,
  lastWeekRanking,
  type RankingPeriod,
  thisMonthRanking,
  thisWeekRanking,
} from '@inzpro/domain/modules/rankings/ranking'
import { Data, type DateTime } from 'effect'

import { allTimeXpPeriod, type XpPeriod } from './XpAward.js'
import * as XpPeriodPolicy from './XpPeriodPolicy.js'

export type RankingScope = Data.TaggedEnum<{
  Period: { readonly period: RankingPeriod }
  ExamSession: { readonly examSessionId: ExamSessionId }
}>

export const RankingScope = Data.taggedEnum<RankingScope>()

const periodXpPeriod = (period: RankingPeriod, now: DateTime.Utc): XpPeriod => {
  switch (period) {
    case thisWeekRanking:
      return XpPeriodPolicy.weeklyXpPeriodOf(now)
    case lastWeekRanking:
      return XpPeriodPolicy.previousWeeklyXpPeriodOf(now)
    case thisMonthRanking:
      return XpPeriodPolicy.monthlyXpPeriodOf(now)
    case lastMonthRanking:
      return XpPeriodPolicy.previousMonthlyXpPeriodOf(now)
    case allTimeRanking:
      return allTimeXpPeriod
  }
}

export const rankingXpPeriod = (scope: RankingScope, now: DateTime.Utc): XpPeriod =>
  RankingScope.$match(scope, {
    Period: ({ period }) => periodXpPeriod(period, now),
    ExamSession: ({ examSessionId }) => XpPeriodPolicy.examSessionXpPeriodOf(examSessionId),
  })
