import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import * as RetryPolicy from './RetryPolicy.js'

const failed = {
  isFinished: true,
  isRetry: false,
  passed: Option.some(false),
  hasFinishedRetry: false,
}

describe('RetryPolicy', () => {
  it.each([
    { source: 'a failed exam', attempt: failed, permitted: true },
    {
      source: 'a passed exam',
      attempt: { ...failed, passed: Option.some(true) },
      permitted: false,
    },
    { source: 'an unfinished exam', attempt: { ...failed, isFinished: false }, permitted: false },
    {
      source: 'a source already retried',
      attempt: { ...failed, hasFinishedRetry: true },
      permitted: false,
    },
    {
      source: 'a full exam without a verdict',
      attempt: { ...failed, passed: Option.none() },
      permitted: false,
    },
    {
      source: 'a retry without a verdict',
      attempt: { ...failed, isRetry: true, passed: Option.none() },
      permitted: true,
    },
  ])('offers a retry of $source: $permitted', ({ attempt, permitted }) => {
    expect(RetryPolicy.permitsRetry(attempt)).toBe(permitted)
  })
})
