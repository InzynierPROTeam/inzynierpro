import { expect, it } from '@effect/vitest'
import { Schema } from 'effect'

import { WrittenClassification } from './QuestionDraft.js'

it('refuses competing importance values for the same path', () => {
  const pathId = '51000000-0000-7000-8000-000000000001'
  const entry = { pathId, importance: 'core' }
  expect(Schema.is(WrittenClassification)({ difficulty: null, importance: [entry] })).toBe(true)
  expect(
    Schema.is(WrittenClassification)({
      difficulty: null,
      importance: [entry, { pathId, importance: 'standard' }],
    }),
  ).toBe(false)
})
