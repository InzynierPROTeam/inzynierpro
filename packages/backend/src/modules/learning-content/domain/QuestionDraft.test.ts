import { expect, it } from '@effect/vitest'
import { flow, Option, Schema } from 'effect'

import { WrittenClassification } from './QuestionDraft.js'

const accepts = flow(Schema.decodeUnknownOption(WrittenClassification), Option.isSome)

it('refuses competing importance values for the same path', () => {
  const pathId = '51000000-0000-7000-8000-000000000001'
  const entry = { pathId, importance: 'core' }
  expect(accepts({ difficulty: null, importance: [entry] })).toBe(true)
  expect(
    accepts({ difficulty: null, importance: [entry, { pathId, importance: 'standard' }] }),
  ).toBe(false)
})

it('only accepts one editorial importance per path and difficulty from one to three', () => {
  const pathId = '10000000-0000-7000-8000-000000000001'
  const entry = { pathId, importance: 'standard' }
  expect(accepts({ difficulty: 3, importance: [entry] })).toBe(true)
  expect(accepts({ difficulty: 4, importance: [] })).toBe(false)
  expect(accepts({ difficulty: 0, importance: [] })).toBe(false)
  expect(accepts({ difficulty: null, importance: [entry, entry] })).toBe(false)
  expect(accepts({ difficulty: null, importance: [{ pathId, importance: 'doubtful' }] })).toBe(
    false,
  )
})
