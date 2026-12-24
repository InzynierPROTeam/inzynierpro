import { describe, expect, it } from '@effect/vitest'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Effect, Option } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'

import type { LearningActivity } from '../domain/LearningActivity.js'
import { activityOf, writtenAnswer } from '../testing/Activity.js'
import { type StoredStreak, streakRepositoryStub } from '../testing/StreakRepositoryStub.js'
import * as StreakProgress from './StreakProgress.js'

const day = (date: string) => DateTime.makeUnsafe(`${date}T23:00:00.000Z`)

const today = day('2026-11-12')

const progressOver = ({ qualifyingDays = [today], ...stored }: StoredStreak = {}) => {
  const { layer, ...stub } = streakRepositoryStub({ ...stored, qualifyingDays })

  const advance = (activity: LearningActivity) =>
    StreakProgress.makeAdvance.pipe(
      Effect.flatMap(advanceStreak => advanceStreak(activity)),
      Effect.provide(layer),
    )

  return { advance, ...stub }
}

const answered = activityOf({ answers: [writtenAnswer(1)] })

describe('StreakProgress', () => {
  it.effect.each([
    ['is below the threshold', { answeredToday: 4 }],
    ['already qualified', { qualified: true }],
  ] as const)('leaves the streak alone when the day %s', ([, stored]) =>
    Effect.gen(function* () {
      const { advance, writes } = progressOver(stored)

      expect(yield* advance(answered)).toEqual([])
      expect(writes).toEqual([])
    }),
  )

  it.effect('spends one bridge for each missed day before counting the day', () =>
    Effect.gen(function* () {
      const { advance, events, bridges } = progressOver({
        bridges: 3,
        lastQualifyingDay: day('2026-11-09'),
      })

      yield* advance(answered)

      expect(events).toEqual([
        ['missed_day', -1],
        ['missed_day', -1],
      ])
      expect(bridges()).toBe(1)
    }),
  )

  it.effect('keeps the bridges when the gap is longer than they cover', () =>
    Effect.gen(function* () {
      const { advance, events, bridges } = progressOver({
        bridges: 1,
        lastQualifyingDay: day('2026-11-09'),
      })

      yield* advance(answered)

      expect([events, bridges()]).toEqual([[], 1])
    }),
  )

  it.effect('reports the streak reached and earns a bridge on the seventh day', () =>
    Effect.gen(function* () {
      const week = Array.from({ length: 7 }, (_, index) =>
        day(`2026-11-${String(6 + index).padStart(2, '0')}`),
      )

      const { advance, events, writes } = progressOver({ qualifyingDays: week })

      expect(yield* advance(answered)).toEqual([7])
      expect(writes).toEqual(['qualified', 'streak 7'])
      expect(events).toEqual([['streak_milestone', 1]])
    }),
  )

  it.effect('fills bridges for a completed round before the passed exam asks for one', () =>
    Effect.gen(function* () {
      const { advance, events, bridges } = progressOver({ bridges: 2 })

      yield* advance(
        activityOf({
          completedRounds: [{ part: 'written', round: LearningRoundNumber.make(1) }],
          finishedExam: Option.some({
            attemptId: MockExamAttemptId.make('0190a000-0000-7000-8000-000000000004'),
            passed: true,
          }),
        }),
      )

      expect(events).toEqual([
        ['completed_round', 3],
        ['passed_mock_exam', 0],
      ])
      expect(bridges()).toBe(5)
    }),
  )
})
