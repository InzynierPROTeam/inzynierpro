import { describe, expect, test } from 'vitest'

import { totalMatching } from './OffsetPagination.js'

describe('total of an offset page read beside its count', () => {
  test.each([
    ['is the count when both reads agree', { counted: 25, offset: 20, limit: 10, rows: 5 }, 25],
    ['includes a row added after the count', { counted: 0, offset: 0, limit: 10, rows: 1 }, 1],
    ['drops a row removed after the count', { counted: 25, offset: 20, limit: 10, rows: 4 }, 24],
    ['is at least the end of a full page', { counted: 9, offset: 10, limit: 10, rows: 10 }, 20],
    ['keeps the count behind a full page', { counted: 40, offset: 10, limit: 10, rows: 10 }, 40],
    ['is zero for an empty first page', { counted: 1, offset: 0, limit: 10, rows: 0 }, 0],
    ['ends before an empty later page', { counted: 25, offset: 20, limit: 10, rows: 0 }, 20],
    ['keeps a count short of an empty page', { counted: 5, offset: 30, limit: 10, rows: 0 }, 5],
  ])('%s', (_, extent, total) => {
    expect(totalMatching(extent)).toBe(total)
  })
})
