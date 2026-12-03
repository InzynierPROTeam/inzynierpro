import { InternalServerError } from '@inzpro/api-contracts/utils/api-error'
import { withHttpServer } from '@inzpro/testing/http'
import { Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import { deleteAccount } from '~api-client/modules/account-deletion.js'

test('an account deletion is confirmed without content', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'DELETE',
        '/api/v1/account-deletion/account',
        HttpServerResponse.empty({ status: 204 }),
      ),
    ],
    async ({ httpClient }) => {
      await expect(runApi(deleteAccount(), httpClient)).resolves.toBeUndefined()
    },
  ))

test('a failed account deletion rejects', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'DELETE',
        '/api/v1/account-deletion/account',
        HttpServerResponse.jsonUnsafe(
          Schema.encodeSync(InternalServerError)(
            new InternalServerError({
              type: 'internal_server_error',
              message: 'Could not delete the account.',
            }),
          ),
          { status: 500 },
        ),
      ),
    ],
    async ({ httpClient }) => {
      await expect(runApi(deleteAccount(), httpClient)).rejects.toBeInstanceOf(InternalServerError)
    },
  ))
