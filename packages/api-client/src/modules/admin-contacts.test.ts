import { OfficeParams } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import { checkOffice } from './admin-contacts.js'

const { officeId } = Schema.decodeSync(OfficeParams)({
  officeId: '52000000-0000-7000-8000-000000000001',
})

test('marks one office as checked', () => {
  let checked = false

  return withHttpServer(
    [
      HttpRouter.route(
        'POST',
        `/api/v1/admin/chambers/contacts/offices/${officeId}/check`,
        Effect.sync(() => {
          checked = true

          return HttpServerResponse.empty()
        }),
      ),
    ],
    async ({ httpClient }) => {
      await runApi(checkOffice({ params: { officeId } }), httpClient)

      expect(checked).toBe(true)
    },
  )
})
