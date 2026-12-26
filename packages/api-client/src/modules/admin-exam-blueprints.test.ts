import {
  BlueprintParams,
  ExamBlueprintPayload,
} from '@inzpro/api-contracts/modules/exam-blueprints/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { publishExamBlueprintVersion } from './admin-exam-blueprints.js'

const { blueprintId } = Schema.decodeSync(BlueprintParams)({
  blueprintId: '20000000-0000-7000-8000-000000000001',
})

const payload = Schema.decodeSync(ExamBlueprintPayload)({
  durationMinutes: 30,
  passThreshold: 1,
  sections: [],
})

test('sends a version of a blueprint', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/mock-exam-blueprints/:blueprintId/versions',
        Effect.gen(function* () {
          const req = yield* HttpServerRequest.HttpServerRequest

          expect(yield* Effect.orDie(req.json)).toEqual(payload)

          return HttpServerResponse.jsonUnsafe({ id: blueprintId, version: 2 })
        }),
      ),
    ],
    async ({ httpClient }) => {
      const published = await runApi(
        publishExamBlueprintVersion({ params: { blueprintId }, payload }),
        httpClient,
      )

      expect(published.version).toBe(2)
    },
  ))
