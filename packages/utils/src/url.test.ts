import { describe, expect, it } from 'vitest'

import { formatDisplayUrl, safeRelativePath } from './url.js'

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

describe('safeRelativePath', () => {
  it('keeps a path of this origin with its query and hash', () => {
    expect(safeRelativePath('/start?tab=1#top', '/')).toBe('/start?tab=1#top')
  })

  it.each([
    undefined,
    'start',
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    '/..//evil.com',
    '/.//evil.com',
  ])('falls back for %s', value => {
    expect(safeRelativePath(value, '/home')).toBe('/home')
  })
})
