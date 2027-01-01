import { describe, expect, it } from '@effect/vitest'

import * as ExamReportPolicy from './ExamReportPolicy.js'

describe('exam reports', () => {
  it('adds subsequent reports to the historical baseline before classification', () => {
    expect(ExamReportPolicy.summarizeReports({ historical: 4, confirmed: 1, official: 2 })).toEqual(
      {
        historical: 4,
        confirmed: 1,
        official: 2,
        total: 5,
        band: 'high',
      },
    )
  })

  it.each([
    [0, 'unobserved'],
    [1, 'single'],
    [2, 'medium'],
    [4, 'medium'],
    [5, 'high'],
    [8, 'high'],
  ] as const)(
    'classifies %i independent recollections without official pools',
    (confirmed, band) => {
      expect(ExamReportPolicy.summarizeReports({ historical: 0, confirmed, official: 3 })).toEqual({
        historical: 0,
        confirmed,
        official: 3,
        total: confirmed,
        band,
      })
    },
  )
})
