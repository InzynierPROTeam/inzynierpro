import { describe, expect, it } from '@effect/vitest'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'

import { listStatusesOf, ordersEveryDocument } from './PathScopeRules.js'

const studied = {
  actsLabel: Option.some('Acts spring'),
  standardsLabel: Option.some('Standards spring'),
  namesActsSessions: true,
  namesStandardsSessions: true,
  namesLearnerActsSession: true,
  namesLearnerStandardsSession: false,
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

  it('says for each list on its own whether it covers the learner’s session', () => {
    expect(listStatusesOf(studied)).toEqual({
      acts: Option.some({ listLabel: 'Acts spring', isCurrent: true }),
      standards: Option.some({ listLabel: 'Standards spring', isCurrent: false }),
    })
  })

  it.each([
    { situation: 'the path has no such list', change: { standardsLabel: Option.none() } },
    {
      situation: 'no list of that kind names a session',
      change: { namesStandardsSessions: false },
    },
  ])('says nothing about standards when $situation', ({ change }) => {
    expect(listStatusesOf({ ...studied, ...change }).standards).toEqual(Option.none())
  })

  it('says nothing to a learner who has not chosen a session', () => {
    expect(listStatusesOf({ ...studied, learnerHasSession: false })).toEqual({
      acts: Option.none(),
      standards: Option.none(),
    })
  })
})
