import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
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
    [10, settings(10, false, 10, 10)],
    [11, settings(10, true, 1, 11)],
  ])('offers the study settings of %i questions', (available, expected) => {
    expect(SessionSettingsPolicy.oralStudySettings(count(available))).toEqual(expected)
  })

  it.each([
    [1, settings(1, false, 1, 1)],
    [10, settings(10, true, 1, 10)],
    [60, settings(10, true, 1, 60)],
  ])('offers a review of %i due questions without padding it', (due, expected) => {
    expect(SessionSettingsPolicy.reviewSessionSettings(count(due))).toEqual(Option.some(expected))
  })

  it('offers no review or favourites session without questions', () => {
    expect(SessionSettingsPolicy.reviewSessionSettings(count(0))).toEqual(Option.none())
    expect(SessionSettingsPolicy.favoritesSessionSettings(count(0))).toEqual(Option.none())
  })

  it('offers favourites as a review does', () => {
    expect(SessionSettingsPolicy.favoritesSessionSettings(count(26))).toEqual(
      Option.some(settings(10, true, 1, 26)),
    )
  })

  it.prop('always allows its own default count', [Available], ([available]) => {
    const offered = SessionSettingsPolicy.oralStudySettings(count(available))

    expect(isAllowedQuestionCount(offered, offered.defaultQuestionCount)).toBe(true)
  })
})
