import { XpHistoryQuery } from '@inzpro/api-contracts/modules/learning-xp/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import { getLearningXp, getXpHistory } from '~api-client/modules/learning-xp.js'

const learningXp = {
  total: 8,
  badges: [{ code: 'streak_7', earnedAt: '2026-11-13T12:00:00.000Z' }],
}

test('the account learning XP is read from the shared contract', () =>
  withHttpServer(
    [HttpRouter.route('GET', '/api/v1/learning-xp', HttpServerResponse.jsonUnsafe(learningXp))],
    async ({ httpClient }) => {
      expect(await runApi(getLearningXp(), httpClient)).toEqual(learningXp)
    },
  ))

const historyEntry = {
  reason: 'written_answer',
  badgeCode: null,
  xp: 12,
  awardCount: 5,
  lastAwardedAt: '2026-11-13T12:00:00.000Z',
}

test('the XP history is read by cursor page', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/learning-xp/history',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          expect(new URL(request.url, 'http://localhost').searchParams.get('cursor')).toBe('next')

          return HttpServerResponse.jsonUnsafe({ data: [historyEntry], meta: { hasMore: false } })
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(
        await runApi(
          getXpHistory({ query: Schema.decodeSync(XpHistoryQuery)({ cursor: 'next' }) }),
          httpClient,
        ),
      ).toEqual({ data: [historyEntry], meta: { hasMore: false } })
    },
  ))
