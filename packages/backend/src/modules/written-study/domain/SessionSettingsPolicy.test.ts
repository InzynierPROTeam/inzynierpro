import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { coveredQuestions, uncoveredQuestions } from '@inzpro/domain/modules/learning/study-session'
import { Option, Schema } from 'effect'
import { isAllowedQuestionCount } from '~backend/modules/learning/public.js'

import * as SessionSettingsPolicy from './SessionSettingsPolicy.js'

const count = (value: number) => QuestionCount.make(value)

const settings = (
  defaultQuestionCount: number,
  canChangeQuestionCount: boolean,
  minimumQuestionCount: number,
  maximumQuestionCount: number,
) => ({
  defaultQuestionCount,
  canChangeQuestionCount,
  minimumQuestionCount,
  maximumQuestionCount,
})

const Available = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 2000 }))

describe('SessionSettingsPolicy', () => {
  it.each([
    [0, settings(0, false, 0, 0)],
    [1, settings(1, false, 1, 1)],
    [25, settings(25, false, 25, 25)],
    [26, settings(26, true, 1, 26)],
  ])('offers the study settings of %i questions', (available, expected) => {
    expect(SessionSettingsPolicy.writtenStudySettings(count(available))).toEqual(expected)
  })

  it.each([
    [1, settings(1, false, 1, 1)],
    [25, settings(25, true, 1, 25)],
    [60, settings(25, true, 1, 60)],
  ])('offers a review of %i due questions without padding it', (due, expected) => {
    expect(SessionSettingsPolicy.reviewSessionSettings(count(due))).toEqual(Option.some(expected))
  })

  it('offers no review or favourites session without questions', () => {
    expect(SessionSettingsPolicy.reviewSessionSettings(count(0))).toEqual(Option.none())
    expect(SessionSettingsPolicy.favoritesSessionSettings(count(0))).toEqual(Option.none())
  })

  it('offers favourites as study does', () => {
    expect(SessionSettingsPolicy.favoritesSessionSettings(count(26))).toEqual(
      Option.some(settings(26, true, 1, 26)),
    )
  })

  it.each([
    ['the uncovered questions', 10, 3, uncoveredQuestions, 7],
    ['every question of a covered document', 10, 10, coveredQuestions, 10],
    ['nothing without published questions', 0, 0, uncoveredQuestions, 0],
  ])('draws %s', (_, availableQuestionCount, completedQuestionCount, selection, questionCount) => {
    expect(
      SessionSettingsPolicy.sessionQuestionPool({
        availableQuestionCount: count(availableQuestionCount),
        completedQuestionCount: count(completedQuestionCount),
      }),
    ).toEqual({ selection, questionCount })
  })

  it.prop('always allows its own default count', [Available], ([available]) => {
    const offered = SessionSettingsPolicy.writtenStudySettings(count(available))

    expect(isAllowedQuestionCount(offered, offered.defaultQuestionCount)).toBe(true)
  })
})
