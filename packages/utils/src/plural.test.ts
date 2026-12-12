import { describe, expect, it } from 'vitest'

import { polishPluralForm } from './plural.js'

describe('Polish plural forms', () => {
  it.each([
    [1, 'one'],
    [2, 'few'],
    [24, 'few'],
    [0, 'many'],
    [5, 'many'],
    [12, 'many'],
    [1.5, 'many'],
  ])('picks the form for %s', (count, form) => {
    expect(polishPluralForm(count)).toBe(form)
  })
})
