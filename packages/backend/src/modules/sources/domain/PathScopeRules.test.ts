import { describe, expect, it } from '@effect/vitest'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'

import { noticeOf, ordersEveryDocument } from './PathScopeRules.js'

const list = {
  label: 'Spring list',
  namesSessions: true,
  namesLearnerSession: false,
  learnerHasSession: true,
}

const first = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000001')

const second = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000002')

describe('PathScopeRules', () => {
  it.each([
    { situation: 'every document once', ordered: [second, first], accepted: true },
    { situation: 'a document left out', ordered: [first], accepted: false },
    { situation: 'a document twice', ordered: [first, first], accepted: false },
  ])('takes an order naming $situation: $accepted', ({ ordered, accepted }) => {
    expect(ordersEveryDocument([first, second], ordered)).toBe(accepted)
  })

  it('says the list of the learner’s session is not out yet and names the one they study', () => {
    expect(noticeOf(list)).toEqual(Option.some({ listLabel: 'Spring list' }))
  })

  it.each([
    { situation: 'the list is the one of their session', change: { namesLearnerSession: true } },
    { situation: 'the path has no list for any session', change: { namesSessions: false } },
    { situation: 'they have not chosen a session', change: { learnerHasSession: false } },
  ])('stays silent when $situation', ({ change }) => {
    expect(noticeOf({ ...list, ...change })).toEqual(Option.none())
  })
})
