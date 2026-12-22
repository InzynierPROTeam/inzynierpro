import { Option } from 'effect'
import { describe, expect, test } from 'vitest'

import { resolutionOfStatusChange } from './submission.rules.js'

describe('resolution of a status change', () => {
  test('a change to resolved or rejected is a resolution', () => {
    expect(resolutionOfStatusChange('received', 'resolved')).toEqual(Option.some('resolved'))
    expect(resolutionOfStatusChange('in_review', 'rejected')).toEqual(Option.some('rejected'))
    expect(resolutionOfStatusChange('resolved', 'rejected')).toEqual(Option.some('rejected'))
  })

  test('a repeated status is not a resolution', () => {
    expect(resolutionOfStatusChange('resolved', 'resolved')).toEqual(Option.none())
    expect(resolutionOfStatusChange('rejected', 'rejected')).toEqual(Option.none())
  })

  test('a change to received or in review is not a resolution', () => {
    expect(resolutionOfStatusChange('received', 'in_review')).toEqual(Option.none())
    expect(resolutionOfStatusChange('resolved', 'received')).toEqual(Option.none())
  })
})
