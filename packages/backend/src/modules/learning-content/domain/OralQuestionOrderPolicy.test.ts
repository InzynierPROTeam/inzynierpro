import { OralCategoryPosition } from '@inzpro/domain/modules/learning-content/oral-question'
import { Option } from 'effect'
import { describe, expect, test } from 'vitest'

import * as OralQuestionOrderPolicy from './OralQuestionOrderPolicy.js'

const move = (from: number, neighbor: number, direction: 'before' | 'after') =>
  OralQuestionOrderPolicy.oralQuestionMove(
    OralCategoryPosition.make(from),
    OralCategoryPosition.make(neighbor),
    direction,
  )

describe('moving an oral question', () => {
  test.each([
    [2, 5, 'before', { from: 2, to: 4, destination: 4, shift: -1 }],
    [2, 5, 'after', { from: 2, to: 5, destination: 5, shift: -1 }],
    [5, 2, 'before', { from: 2, to: 5, destination: 2, shift: 1 }],
    [5, 2, 'after', { from: 3, to: 5, destination: 3, shift: 1 }],
  ] as const)('from %i next to %i (%s)', (from, neighbor, direction, expected) => {
    expect(move(from, neighbor, direction)).toEqual(Option.some(expected))
  })

  test.each([
    [2, 3, 'before'],
    [3, 2, 'after'],
    [4, 4, 'before'],
  ] as const)('leaves %i beside %i (%s) where it is', (from, neighbor, direction) => {
    expect(move(from, neighbor, direction)).toEqual(Option.none())
  })
})
