import { describe, expect, test } from 'vitest'

import {
  aidReference,
  canBeEssential,
  directBasisReference,
  topicReference,
} from './question-reference.js'

describe('question references', () => {
  test.each([
    [directBasisReference, true],
    [aidReference, true],
    [topicReference, false],
  ] as const)('of the %s kind', (kind, essential) => {
    expect(canBeEssential(kind)).toBe(essential)
  })
})
