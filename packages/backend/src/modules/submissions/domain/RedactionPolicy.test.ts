import { describe, expect, it } from '@effect/vitest'
import { DateTime } from 'effect'

import * as RedactionPolicy from './RedactionPolicy.js'

describe('RedactionPolicy', () => {
  it('keeps an original for 30 days', () => {
    expect(
      RedactionPolicy.redactionExpiry(DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')),
    ).toEqual(DateTime.makeUnsafe('2026-12-13T08:00:00.000Z'))
  })

  it.each([
    ['question_report', 0, 'comment', true],
    ['question_report', 1, 'comment', false],
    ['question_report', 0, 'text', false],
    ['app_report', 0, 'text', true],
    ['app_report', 1, 'text', false],
    ['app_report', 0, 'comment', false],
    ['recalled_question_set', 1, 'text', true],
    ['recalled_question_set', 2, 'note', true],
    ['recalled_question_set', 0, 'text', false],
    ['recalled_question_set', 1, 'comment', false],
  ] as const)('%s position %d field %s: %s', (type, position, field, redactable) => {
    expect(RedactionPolicy.isRedactable(type, { position, field })).toBe(redactable)
  })
})
