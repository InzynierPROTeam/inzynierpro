import type { Streak } from '@inzpro/api-contracts/modules/streak/responses'
import { formatWarsawIsoDate, getWarsawHour, type DateInput } from '@inzpro/utils/date'
import { Option } from 'effect'
import { type PolishPluralForm, polishPluralForm } from '~platform/utils/plural'

export const formatDays = (days: number) => `${days} ${days === 1 ? 'dzień' : 'dni'}`

const answerNoun: Record<PolishPluralForm, string> = {
  one: 'odpowiedź',
  few: 'odpowiedzi',
  many: 'odpowiedzi',
}

export const formatAnswers = (answers: number) =>
  `${answers} ${answerNoun[polishPluralForm(answers)]}`

const streakWarningStartHour = 18

export const getStreakWarningAnswersLeft = (
  streak: Streak,
  now: DateInput,
): Option.Option<number> =>
  getWarsawHour(now) >= streakWarningStartHour && streak.currentStreak > 0 && !streak.todayQualifies
    ? Option.some(Math.max(streak.dailyAnswerThreshold - streak.todayAnswerCount, 1))
    : Option.none()

export const isStreakSettledToday = (streak: Streak, fetchedAt: DateInput, now: DateInput) =>
  streak.todayQualifies && formatWarsawIsoDate(fetchedAt) === formatWarsawIsoDate(now)
