import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import { noticeOf } from './PathScopeRules.js'

const list = {
  label: 'Spring list',
  namesSessions: true,
  namesLearnerSession: false,
  learnerHasSession: true,
}

describe('PathScopeRules', () => {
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
