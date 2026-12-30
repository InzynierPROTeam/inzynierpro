import { Schema, Result } from 'effect'
import { expect, it } from 'vitest'

import { candidateValidation, DirectCandidate, ImportedCandidate } from './format.js'

it('accepts incomplete evidence but refuses identifiers and invalid paths', () => {
  const direct = {
    kind: 'written',
    question: 'Przykład?',
    answers: [{ text: 'A' }],
    statistics: { occurrences: 0 },
  }

  const decode = Schema.decodeUnknownResult(DirectCandidate, candidateValidation)

  expect(Result.isSuccess(decode(direct))).toBe(true)

  for (const extra of [
    { externalId: '0190a000-0000-7000-8000-000000000001' },
    { statistics: { author: 'X' } },
    { question: '@contact' },
    { question: 'Tel. 123.456.789' },
    { question: '   ' },
    { answer: 'X' },
    { assessment: { difficulty: 4 } },
    { statistics: { addedAt: '2026-02-29' } },
    {
      classification: {
        paths: ['PIIB/inzynieryjna-wyburzeniowa/kierowanie/w-ograniczonym-zakresie'],
      },
    },
  ]) {
    expect(Result.isSuccess(decode({ ...direct, ...extra })), JSON.stringify(extra)).toBe(false)
  }

  expect(Schema.is(ImportedCandidate)(direct)).toBe(false)
})
