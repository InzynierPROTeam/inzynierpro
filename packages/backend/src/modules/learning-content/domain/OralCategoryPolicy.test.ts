import { describe, expect, it } from '@effect/vitest'

import * as OralCategoryPolicy from './OralCategoryPolicy.js'

describe('the categories of a path', () => {
  it.each([
    { situation: 'every category once', ordered: ['b', 'a'], accepted: true },
    { situation: 'a category left out', ordered: ['a'], accepted: false },
    { situation: 'a category twice', ordered: ['a', 'a'], accepted: false },
    { situation: 'a category of another path', ordered: ['a', 'c'], accepted: false },
  ])('judges an order with $situation', ({ ordered, accepted }) => {
    expect(OralCategoryPolicy.ordersEvery(['a', 'b'], ordered)).toBe(accepted)
  })

  it('tells which paths a choice adds and removes', () => {
    expect(OralCategoryPolicy.pathChanges(['a', 'b'], ['b', 'c', 'c'])).toEqual({
      added: ['c'],
      removed: ['a'],
    })
  })
})
