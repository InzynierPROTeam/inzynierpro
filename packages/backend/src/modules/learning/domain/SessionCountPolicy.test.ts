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

const Bound = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 500 }))
const Distance = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 500 }))

const isAllowed = (minimum: number, maximum: number, count: number) =>
  SessionCountPolicy.isAllowedQuestionCount(settingsOf(minimum, maximum), QuestionCount.make(count))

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
    'allows every count from the minimum up to the maximum',
    [Bound, Distance, Distance],
    ([minimum, above, below]) => {
      const count = minimum + above

      expect(isAllowed(minimum, count + below, count)).toBe(true)
    },
  )

  it.prop('refuses a count past either bound', [Bound, Distance, Distance], ([low, span, past]) => {
    const minimum = low + past + 1
    const maximum = minimum + span

    expect(isAllowed(minimum, maximum, low - 1)).toBe(false)
    expect(isAllowed(minimum, maximum, maximum + 1 + past)).toBe(false)
  })
})
