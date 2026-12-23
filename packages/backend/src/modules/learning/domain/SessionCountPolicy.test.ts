import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'

import * as SessionCountPolicy from './SessionCountPolicy.js'

const settingsOf = (minimum: number, maximum: number) => ({
  defaultQuestionCount: QuestionCount.make(maximum),
  canChangeQuestionCount: true,
  minimumQuestionCount: QuestionCount.make(minimum),
  maximumQuestionCount: QuestionCount.make(maximum),
})

const counts = [
  [5, 20, 4, false],
  [5, 20, 5, true],
  [5, 20, 20, true],
  [5, 20, 21, false],
  [0, 0, 0, false],
] as const

const Count = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 500 }))

describe('SessionCountPolicy', () => {
  it.each(counts)(
    'between %i and %i questions, %i is allowed: %s',
    (minimum, maximum, count, allowed) => {
      expect(
        SessionCountPolicy.isAllowedQuestionCount(
          settingsOf(minimum, maximum),
          QuestionCount.make(count),
        ),
      ).toBe(allowed)
    },
  )

  it.prop(
    'allows exactly the positive counts inside the bounds',
    [Count, Count, Count],
    ([minimum, maximum, count]) => {
      expect(
        SessionCountPolicy.isAllowedQuestionCount(
          settingsOf(minimum, maximum),
          QuestionCount.make(count),
        ),
      ).toBe(count > 0 && count >= minimum && count <= maximum)
    },
  )
})
