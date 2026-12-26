import { describe, expect, it } from '@effect/vitest'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option, Schema } from 'effect'

import { LearningRoundNumber } from './LearningRound.js'
import * as LearningRoundPolicy from './LearningRoundPolicy.js'

const progressOf = (round: number, questionCount: number, coveredQuestionCount: number) => ({
  round: LearningRoundNumber.make(round),
  questionCount: QuestionCount.make(questionCount),
  coveredQuestionCount: QuestionCount.make(coveredQuestionCount),
})

const rounds = [
  ['an untouched first round', progressOf(1, 3, 0), false, 1, false],
  ['a round in progress', progressOf(2, 3, 2), false, 2, false],
  ['an untouched later round', progressOf(2, 3, 0), false, 2, true],
  ['a fully covered round', progressOf(2, 3, 3), true, 3, true],
  ['a round with more covered than left', progressOf(1, 3, 4), true, 2, true],
  ['a path without questions', progressOf(1, 0, 0), false, 1, false],
] as const

const Size = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 500 }))
const Surplus = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 500 }))
const Round = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 50 }))

describe('LearningRoundPolicy', () => {
  it.each(rounds)('reads %s', (_, progress, complete, current, isNew) => {
    expect(LearningRoundPolicy.isLearningRoundComplete(progress)).toBe(complete)
    expect(LearningRoundPolicy.currentLearningRound(progress)).toBe(current)
    expect(LearningRoundPolicy.isNewLearningRound(progress)).toBe(isNew)
  })

  it.each(rounds)('closes %s only once it is covered', (_, progress, complete, current) => {
    expect(LearningRoundPolicy.roundToClose(progress)).toEqual(
      complete ? Option.some({ round: progress.round, next: current }) : Option.none(),
    )
  })

  it.prop(
    'stays in a round while any question is left in it',
    [Round, Size, Surplus],
    ([round, left, covered]) => {
      const progress = progressOf(round, covered + left, covered)

      expect(LearningRoundPolicy.currentLearningRound(progress)).toBe(round)
      expect(LearningRoundPolicy.isLearningRoundComplete(progress)).toBe(false)
    },
  )

  it.prop(
    'moves to the next round once nothing is left in it',
    [Round, Size, Surplus],
    ([round, questions, surplus]) => {
      const progress = progressOf(round, questions, questions + surplus)

      expect(LearningRoundPolicy.currentLearningRound(progress)).toBe(round + 1)
      expect(LearningRoundPolicy.isNewLearningRound(progress)).toBe(true)
    },
  )
})
