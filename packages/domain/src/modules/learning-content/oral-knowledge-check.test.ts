import { describe, expect, it } from 'vitest'

import {
  hasFormatOptionCount,
  hasValidKnowledgeCheckOptions,
  isTrueCorrect,
  trueFalseCheckOptions,
} from './oral-knowledge-check.js'

describe('knowledge check option count', () => {
  it.each([
    ['single_choice', 3, true],
    ['single_choice', 4, false],
    ['single_choice', 2, false],
    ['multiple_choice', 4, true],
    ['multiple_choice', 3, false],
    ['true_false', 2, true],
    ['true_false', 3, false],
  ] as const)('a %s check with %i options is valid: %s', (format, optionCount, isValid) =>
    expect(hasFormatOptionCount(format, optionCount)).toBe(isValid),
  )
})

const options = (...correct: ReadonlyArray<boolean>) =>
  correct.map((isCorrect, index) => ({ text: `Option ${index + 1}`, isCorrect }))

describe('knowledge check options', () => {
  it.each([
    ['single_choice', options(true, false, false), true],
    ['single_choice', options(true, true, false), false],
    ['single_choice', options(false, false, false), false],
    ['multiple_choice', options(true, true, false, false), true],
    ['multiple_choice', options(true, true, true, true), true],
    ['multiple_choice', options(false, false, false, false), false],
  ] as const)('%s options %j are valid: %s', (format, chosen, isValid) =>
    expect(hasValidKnowledgeCheckOptions(format, chosen)).toBe(isValid),
  )

  it('refuses options with the same text', () =>
    expect(
      hasValidKnowledgeCheckOptions('single_choice', [
        { text: 'Option 1', isCorrect: true },
        { text: ' Option 1 ', isCorrect: false },
        { text: 'Option 2', isCorrect: false },
      ]),
    ).toBe(false))
})

describe('true or false options', () => {
  it.each([
    [true, [true, false]],
    [false, [false, true]],
  ])('a statement that is %s marks exactly the matching option', (answer, correct) => {
    const built = trueFalseCheckOptions(answer)

    expect(built.map(option => option.text)).toEqual(['Prawda', 'Fałsz'])
    expect(built.map(option => option.isCorrect)).toEqual(correct)
    expect(isTrueCorrect(built)).toBe(answer)
  })
})
