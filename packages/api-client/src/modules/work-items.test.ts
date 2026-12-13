import { WorkAssigneesQuery } from '@inzpro/api-contracts/modules/work-items/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { getWorkCounts, listWorkAssignees } from './work-items.js'

test('the queue counters describe the signed-in editor', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/work-counts',
        HttpServerResponse.jsonUnsafe({
          mine: 3,
          unassigned: 2,
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(await runApi(getWorkCounts(), httpClient)).toMatchObject({ mine: 3, unassigned: 2 })
    },
  ))

test('the assignee picker preserves the search when requesting another page', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/work-assignees',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          expect(Object.fromEntries(new URL(request.url, 'http://localhost').searchParams)).toEqual(
            { page: '2', limit: '10', search: 'Anna' },
          )

          return HttpServerResponse.jsonUnsafe({
            data: [],
            meta: { page: 2, limit: 10, total: 10, offset: 10 },
          })
        }),
      ),
    ],
    async ({ httpClient }) => {
      const query = Schema.decodeSync(WorkAssigneesQuery)({
        page: '2',
        limit: '10',
        search: 'Anna',
      })

      const options = await runApi(listWorkAssignees({ query }), httpClient)
      expect(options.meta.offset).toBe(10)
    },
  ))
