import { Percent } from '@inzpro/domain/common/percent'
import type { MockExamAttemptStatus } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Option } from 'effect'
import { describe, expect, it } from 'vitest'

import { getExamResultPosterContent, getPosterHashtags, getStreakPosterContent } from './poster.js'

describe('streak poster', () => {
  it('names the days of a running streak', () => {
    expect(getStreakPosterContent({ streak: StreakLength.make(1) }).subtitle).toBe('Dzień z rzędu')
    expect(getStreakPosterContent({ streak: StreakLength.make(12) }).subtitle).toBe('Dni z rzędu')
  })

  it('invites to start when there is no streak yet', () =>
    expect(getStreakPosterContent({ streak: StreakLength.make(0) }).subtitle).toBe(
      'Dzisiaj zaczynam',
    ))

  it('adds a caption', () =>
    expect(getStreakPosterContent({ streak: StreakLength.make(40) }).description).not.toBe(''))
})

describe('poster hashtags', () => {
  it('add the exam session to the main hashtag', () =>
    expect(getPosterHashtags('Sesja jesienna 2026')).toEqual([
      'Uprawnienia Budowlane',
      'Sesja jesienna 2026',
    ]))
})

const path = {
  specialization: { name: 'Konstrukcyjno-budowlana' },
  qualificationKind: { name: 'Projektowanie i kierowanie' },
  qualificationScope: { name: 'Bez ograniczeń' },
}

const attempt = (status: MockExamAttemptStatus, passed: boolean | null = true) => ({
  status,
  result:
    status === 'finished' ? { correct: 7, incorrect: 3, percent: Percent.make(70), passed } : null,
})

describe('mock exam result poster', () => {
  it('shows the score, the positive result and the path of a passed attempt', () =>
    expect(Option.getOrThrow(getExamResultPosterContent(attempt('finished'), path))).toMatchObject({
      result: Option.some('Pozytywny'),
      percentage: '70%',
      correctAnswers: 7,
      totalQuestions: 10,
      pathName: 'Konstrukcyjno-budowlana',
      pathDetails: 'Projektowanie i kierowanie • Bez ograniczeń',
    }))

  it('shows the negative result of a failed attempt', () =>
    expect(
      Option.getOrThrow(getExamResultPosterContent(attempt('finished', false), path)).result,
    ).toEqual(Option.some('Negatywny')))

  it('shows no result for an incomplete attempt', () =>
    expect(
      Option.getOrThrow(getExamResultPosterContent(attempt('finished', null), path)).result,
    ).toEqual(Option.none()))

  it.each(['abandoned', 'in-progress', 'paused'] as const)(
    'refuses an attempt that is %s',
    status => expect(getExamResultPosterContent(attempt(status), path)).toEqual(Option.none()),
  )
})
