import { Schema, Result } from 'effect'
import { expect, it } from 'vitest'

import fixture from '../fixture.json' with { type: 'json' }
import schema from '../schema.json' with { type: 'json' }
import {
  candidateValidation,
  DirectCandidate,
  CandidateArchive,
  ImportedCandidate,
} from './format.js'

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
    { externalId: fixture.catalogue.categories[0]?.id ?? '' },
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

it('publishes the current export contract and a valid synthetic archive', () => {
  expect(Schema.is(CandidateArchive)(fixture)).toBe(true)

  const { schema: root, definitions } = Schema.toJsonSchemaDocument(
    CandidateArchive,
    candidateValidation,
  )

  expect(schema).toEqual({ ...root, $defs: definitions })
})
