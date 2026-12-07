import { describe, expect, it } from 'vitest'

import { formatDisplayUrl } from './url.js'

describe('formatDisplayUrl', () => {
  it('drops the protocol, www and a trailing slash', () => {
    expect(formatDisplayUrl('https://www.piib.org.pl/')).toBe('piib.org.pl')
    expect(formatDisplayUrl('http://facebook.com/piib/')).toBe('facebook.com/piib')
  })

  it('keeps the path and query', () => {
    expect(formatDisplayUrl('https://bip.example.pl/kontakt?id=2')).toBe(
      'bip.example.pl/kontakt?id=2',
    )
  })
})
