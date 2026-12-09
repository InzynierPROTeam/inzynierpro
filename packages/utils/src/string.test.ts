import { describe, expect, it } from 'vitest'

import { joinWithDivider } from './string.js'

describe('joinWithDivider', () => {
  it('joins parts with the default divider', () => {
    expect(joinWithDivider(['Projektowanie', 'Bez ograniczeń'])).toBe(
      'Projektowanie ◦ Bez ograniczeń',
    )
  })

  it('joins parts with a custom divider', () => {
    expect(joinWithDivider(['a', 'b', 'c'], ' • ')).toBe('a • b • c')
  })

  it('returns a single part unchanged', () => {
    expect(joinWithDivider(['a'])).toBe('a')
  })
})
