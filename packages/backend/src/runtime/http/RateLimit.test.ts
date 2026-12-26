import { describe, expect, it } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import {
  AccountReadLimit,
  AccountWriteLimit,
  AdminBootstrapLimit,
  PublicReadLimit,
  SubmissionAttemptLimit,
} from '@inzpro/api-contracts/middleware/rate-limit/api'
import { HttpApi } from 'effect/http-api'

const rateLimits: ReadonlySet<string> = new Set(
  [
    PublicReadLimit,
    AdminBootstrapLimit,
    AccountReadLimit,
    AccountWriteLimit,
    SubmissionAttemptLimit,
  ].map(middleware => middleware.key),
)

const unlimitedEndpoints = ['HealthCheck.CheckHealth']

const endpointsWithDailyQuota = [
  'SubmissionIntake.ReportQuestion',
  'SubmissionIntake.SubmitRecalledQuestionSet',
  'SubmissionIntake.SubmitAppReport',
]

describe('rate limits of the API', () => {
  it('declares exactly one limit on every endpoint except the health check', () => {
    const limitCounts: Array<readonly [string, number]> = []

    HttpApi.reflect(Api, {
      onGroup: () => {},
      onEndpoint: ({ group, endpoint }) => {
        limitCounts.push([
          `${group.identifier}.${endpoint.identifier}`,
          [...endpoint.middlewares].filter(middleware => rateLimits.has(middleware.key)).length,
        ])
      },
    })

    expect(limitCounts.filter(([, count]) => count !== 1)).toStrictEqual(
      unlimitedEndpoints.map(endpoint => [endpoint, 0]),
    )
  })

  it('limits attempts apart from other writes where the handler counts a daily quota', () => {
    const attemptLimited: Array<string> = []

    HttpApi.reflect(Api, {
      onGroup: () => {},
      onEndpoint: ({ group, endpoint }) => {
        if ([...endpoint.middlewares].some(({ key }) => key === SubmissionAttemptLimit.key)) {
          attemptLimited.push(`${group.identifier}.${endpoint.identifier}`)
        }
      },
    })

    expect(attemptLimited).toStrictEqual(endpointsWithDailyQuota)
  })
})
