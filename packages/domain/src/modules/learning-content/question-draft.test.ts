import { describe, expect, test } from 'vitest'

import { hasDistinctAnswers, hasSingleCorrectAnswer } from './question-draft.js'

const answers = (...texts: ReadonlyArray<string>) =>
  texts.map((text, index) => ({ text, isCorrect: index === 0 }))

describe('written answers', () => {
  test('differ from one another', () => {
    expect(hasDistinctAnswers(answers('0,9 m', '0,8 m', '1,2 m'))).toBe(true)
  })

  test('that differ only by surrounding spaces are the same answer', () => {
    expect(hasDistinctAnswers(answers('0,9 m', ' 0,9 m ', '1,2 m'))).toBe(false)
  })

  test.each([
    { correct: [false, false, false], valid: false },
    { correct: [false, true, false], valid: true },
    { correct: [true, true, false], valid: false },
  ])('have exactly one correct answer: $correct', ({ correct, valid }) => {
    expect(hasSingleCorrectAnswer(correct.map(isCorrect => ({ text: 'a', isCorrect })))).toBe(valid)
  })
})
