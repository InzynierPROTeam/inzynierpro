import { describe, expect, it } from 'vitest'

import { formatNumber } from './number.js'

describe('number formatting', () => {
  it('groups digits the way the language does', () => {
    expect(formatNumber(12500.5)).toBe('12\u00a0500,5')
    expect(formatNumber(12500.5, 'en')).toBe('12,500.5')
  })
})
