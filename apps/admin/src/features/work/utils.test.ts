import { Uuid } from '@inzpro/domain/common/id'
import { expect, test } from 'vitest'

import { shouldOfferClosure } from './utils'

test('the publication prompt is only for the matching revision on an active item', () => {
  const revision = Uuid.make('e2030000-0000-7000-8000-000000000001')
  const other = Uuid.make('e2030000-0000-7000-8000-000000000002')
  const item = { status: 'open', resolvingRevisionId: revision } as const
  expect(shouldOfferClosure(item, revision)).toBe(true)
  expect(shouldOfferClosure({ ...item, status: 'in_progress' }, revision)).toBe(true)
  expect(shouldOfferClosure(item, undefined)).toBe(false)
  expect(shouldOfferClosure(item, other)).toBe(false)
  expect(shouldOfferClosure({ ...item, status: 'done' }, revision)).toBe(false)
  expect(shouldOfferClosure({ ...item, status: 'dismissed' }, revision)).toBe(false)
  expect(shouldOfferClosure({ ...item, status: 'merged' }, revision)).toBe(false)
})
