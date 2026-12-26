import { describe, expect, it } from '@effect/vitest'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Option, Schema } from 'effect'

import * as AnswerSheetFixtures from '../testing/AnswerSheetFixtures.js'
import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as ExamScoringPolicy from './ExamScoringPolicy.js'

const retry = {
  ...AttemptFixtures.finished,
  retryOf: Option.some(MockExamAttemptId.make(AttemptFixtures.uuid(9))),
}

const Marks = Schema.Array(Schema.Literals(['correct', 'wrong', 'unanswered', 'withdrawn']))

describe('ExamScoringPolicy', () => {
  it('passes at the threshold, counts unanswered questions as wrong and scores each section', () => {
    const sheet = AnswerSheetFixtures.answerSheet(
      2,
      ['correct', 'correct'],
      ['wrong', 'unanswered'],
    )

    expect(ExamScoringPolicy.score(AttemptFixtures.finished, sheet)).toMatchObject({
      correct: 2,
      incorrect: 2,
      unanswered: 1,
      scored: 4,
      percent: 50,
      passed: Option.some(true),
      activeSeconds: 240,
      pauseCount: 0,
      pauseSeconds: 0,
      sections: [
        { questionCount: 2, correct: 2 },
        { questionCount: 2, correct: 0 },
      ],
    })
  })

  it('fails immediately below the threshold', () => {
    const sheet = AnswerSheetFixtures.answerSheet(2, ['correct', 'wrong', 'wrong'])

    expect(ExamScoringPolicy.score(AttemptFixtures.finished, sheet)).toMatchObject({
      percent: 33,
      passed: Option.some(false),
    })
  })

  it('leaves a withdrawn question out of the score and gives no verdict', () => {
    const sheet = AnswerSheetFixtures.answerSheet(
      1,
      ['correct', 'withdrawn', 'wrong'],
      ['withdrawn'],
    )

    expect(ExamScoringPolicy.score(AttemptFixtures.finished, sheet)).toMatchObject({
      correct: 1,
      scored: 2,
      percent: 50,
      passed: Option.none(),
      sections: [
        { questionCount: 2, correct: 1 },
        { questionCount: 0, correct: 0 },
      ],
    })
  })

  it('scores nothing when every question was withdrawn', () => {
    const sheet = AnswerSheetFixtures.answerSheet(1, ['withdrawn', 'withdrawn'])

    expect(ExamScoringPolicy.score(AttemptFixtures.finished, sheet)).toMatchObject({
      correct: 0,
      incorrect: 0,
      unanswered: 0,
      scored: 0,
      percent: 0,
      passed: Option.none(),
    })
  })

  it('passes a retry only when every question is answered correctly', () => {
    const sheet = AnswerSheetFixtures.answerSheet(1, ['correct', 'wrong'])

    expect(ExamScoringPolicy.score(retry, sheet).passed).toEqual(Option.some(false))
    expect(
      ExamScoringPolicy.score(retry, AnswerSheetFixtures.answerSheet(1, ['correct', 'correct']))
        .passed,
    ).toEqual(Option.some(true))
  })

  it.prop('counts every scored question once, in exactly one section', [Marks, Marks], sections => {
    const result = ExamScoringPolicy.score(
      AttemptFixtures.finished,
      AnswerSheetFixtures.answerSheet(1, ...sections),
    )

    const marks = sections.flat()
    const scored = marks.filter(mark => mark !== 'withdrawn')

    expect(result.correct + result.incorrect).toBe(scored.length)
    expect(result.scored).toBe(scored.length)
    expect(result.unanswered).toBeLessThanOrEqual(result.incorrect)
    expect(result.percent).toBeGreaterThanOrEqual(0)
    expect(result.percent).toBeLessThanOrEqual(100)
    expect(result.sections.reduce((total, section) => total + section.correct, 0)).toBe(
      result.correct,
    )
    expect(result.sections.reduce((total, section) => total + section.questionCount, 0)).toBe(
      result.scored,
    )
  })
})
