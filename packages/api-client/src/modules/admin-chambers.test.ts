import { ExamSessionParams } from '@inzpro/api-contracts/modules/admin-chambers/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { deleteExamSession } from './admin-chambers.js'

const { sessionId } = Schema.decodeSync(ExamSessionParams)({
  sessionId: '90000000-0000-7000-8000-000000000001',
})

test('deletes one exam session', () => {
  let deleted = false

  return withHttpServer(
    [
      HttpRouter.route(
        'DELETE',
        `/api/v1/admin/chambers/sessions/${sessionId}`,
        Effect.sync(() => {
          deleted = true

          return HttpServerResponse.empty()
        }),
      ),
    ],
    async ({ httpClient }) => {
      await runApi(deleteExamSession({ params: { sessionId } }), httpClient)

      expect(deleted).toBe(true)
    },
  )
})
