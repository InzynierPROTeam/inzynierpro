import { StaffAccountNotFound } from '@inzpro/api-contracts/modules/staff/errors'
import {
  AddTeamMemberPayload,
  ChangeTeamMemberAccessPayload,
  TeamMemberParams,
  TeamQuery,
} from '@inzpro/api-contracts/modules/staff/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'
import {
  addTeamMember,
  changeTeamMemberAccess,
  listTeam,
  removeTeamMember,
} from '~api-client/modules/staff.js'

const userId = Schema.decodeSync(TeamMemberParams.fields.userId)(
  '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a',
)

const member = {
  userId,
  name: 'Anna Nowak',
  email: 'anna@example.com',
  image: null,
  role: 'staff',
  permissions: ['team:manage'],
}

test('the team list sends its search, sort and page and returns the total', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'GET',
        '/api/v1/admin/team',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest

          expect(Object.fromEntries(new URL(request.url, 'http://localhost').searchParams)).toEqual(
            { search: 'anna', sortBy: 'email', sortDirection: 'desc', page: '2' },
          )

          return HttpServerResponse.jsonUnsafe({
            data: [member],
            meta: { total: 21, page: 2, limit: 20, offset: 20 },
          })
        }),
      ),
    ],
    async ({ httpClient }) => {
      const query = Schema.decodeSync(TeamQuery)({
        search: 'anna',
        sortBy: 'email',
        sortDirection: 'desc',
        page: '2',
      })

      expect(await runApi(listTeam({ query }), httpClient)).toEqual({
        data: [member],
        meta: { total: 21, page: 2, limit: 20, offset: 20 },
      })
    },
  ))

test('adding an unknown e-mail fails with the typed account error', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/team',
        HttpServerResponse.jsonUnsafe(
          Schema.encodeSync(StaffAccountNotFound)(
            new StaffAccountNotFound({
              type: 'staff_account_not_found',
              message: 'No account uses this e-mail address.',
            }),
          ),
          { status: 404 },
        ),
      ),
    ],
    async ({ httpClient }) => {
      const payload = Schema.decodeSync(AddTeamMemberPayload)({
        email: 'nobody@example.com',
        access: { role: 'admin' },
      })

      await expect(runApi(addTeamMember({ payload }), httpClient)).rejects.toBeInstanceOf(
        StaffAccountNotFound,
      )
    },
  ))

test('changing access returns the member and removing returns nothing', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'PUT',
        `/api/v1/admin/team/${userId}/access`,
        HttpServerResponse.jsonUnsafe(member),
      ),
      HttpRouter.route(
        'DELETE',
        `/api/v1/admin/team/${userId}`,
        HttpServerResponse.empty({ status: 204 }),
      ),
    ],
    async ({ httpClient }) => {
      const payload = Schema.decodeSync(ChangeTeamMemberAccessPayload)({
        access: { role: 'staff', permissions: ['team:manage'] },
      })

      expect(
        await runApi(changeTeamMemberAccess({ params: { userId }, payload }), httpClient),
      ).toEqual(member)
      await expect(
        runApi(removeTeamMember({ params: { userId } }), httpClient),
      ).resolves.toBeUndefined()
    },
  ))
