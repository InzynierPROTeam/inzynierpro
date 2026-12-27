import { StageDateParams } from '@inzpro/api-contracts/modules/admin-process/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { checkStageDate } from './admin-process.js'

const { dateId } = Schema.decodeSync(StageDateParams)({
  dateId: '61000000-0000-7000-8000-000000000001',
})

test('marks one stage date as checked', () => {
  let checked = false

  return withHttpServer(
    [
      HttpRouter.route(
        'POST',
        `/api/v1/admin/chambers/process/dates/${dateId}/check`,
        Effect.sync(() => {
          checked = true

          return HttpServerResponse.empty()
        }),
      ),
    ],
    async ({ httpClient }) => {
      await runApi(checkStageDate({ params: { dateId } }), httpClient)

      expect(checked).toBe(true)
    },
  )
})
