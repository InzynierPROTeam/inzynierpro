import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  activeStudySession,
  endedStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import { DateTime, Option, Schema } from 'effect'

import { answeredPercent, correctPercent, studySessionStatus } from './StudySessionProgress.js'

const sessionOf = (questionCount: number, skippedCount: number, answeredCount: number) => ({
  questionCount: QuestionCount.make(questionCount),
  skippedCount: QuestionCount.make(skippedCount),
  answeredCount: QuestionCount.make(answeredCount),
})

const sessions = [
  ['an untouched session', sessionOf(4, 0, 0), 0, 0, 0],
  ['a partly answered session', sessionOf(4, 0, 3), 2, 75, 50],
  ['a session with a withdrawn question', sessionOf(4, 1, 3), 3, 100, 100],
  ['a session whose questions were all withdrawn', sessionOf(2, 2, 0), 0, 0, 0],
] as const

const Count = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 100 }))

describe('StudySessionProgress', () => {
  it('is active until it has an end', () => {
    expect(studySessionStatus({ endedAt: Option.none() })).toBe(activeStudySession)
    expect(
      studySessionStatus({
        endedAt: Option.some(DateTime.makeUnsafe('2027-01-14T12:00:00.000Z')),
      }),
    ).toBe(endedStudySession)
  })

  it.each(sessions)('counts the percents of %s', (_, session, correct, answered, right) => {
    expect(answeredPercent(session)).toBe(answered)
    expect(correctPercent({ correct }, session)).toBe(right)
  })

  it.prop(
    'stays between nothing and everything for any session',
    [Count, Count, Count],
    ([scored, skipped, answered]) => {
      const session = sessionOf(scored + skipped, skipped, Math.min(answered, scored))

      expect(answeredPercent(session)).toBeGreaterThanOrEqual(0)
      expect(answeredPercent(session)).toBeLessThanOrEqual(100)
    },
  )
})
