import { expect } from '@effect/vitest'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Effect, Layer } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor, signedOutDevice } from '~backend/testing/TestVisitor.js'

import { postAuth, request } from '../testing/Devices.js'

integration('the profile settings endpoints', shared => {
  shared.layer(Layer.empty)(it => {
    it.effect('store the settings of the caller and show them in the session', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor
        const stranger = yield* signedInVisitor
        const strangerSettings = yield* stranger.client.ProfileSettings.GetProfileSettings()

        expect(strangerSettings.privateProfile).toBe(false)

        yield* client.ProfileSettings.RenameProfile({ payload: { name: '  Jan Kowalski  ' } })
        yield* client.ProfileSettings.SetProfilePrivacy({ payload: { privateProfile: true } })

        expect(yield* client.ProfileSettings.GetProfileSettings()).toEqual({
          name: 'Jan Kowalski',
          privateProfile: true,
        })
        expect(yield* client.Identity.GetCurrentSession()).toMatchObject({
          user: { name: 'Jan Kowalski' },
        })
        expect(yield* stranger.client.ProfileSettings.GetProfileSettings()).toEqual(
          strangerSettings,
        )
      }),
    )

    it.effect('refuse a name that is blank after trimming and keep the old one', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor
        const before = yield* client.ProfileSettings.GetProfileSettings()

        expect(
          yield* Effect.flip(client.ProfileSettings.RenameProfile({ payload: { name: '   ' } })),
        ).toBeInstanceOf(InvalidRequest)
        expect(yield* client.ProfileSettings.GetProfileSettings()).toEqual(before)
      }),
    )

    it.effect('cannot be bypassed through the authentication routes', () =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor

        expect((yield* postAuth(visitor, 'update-user', { name: '' })).status).toBe(404)
      }),
    )

    it.effect.each([
      { method: 'GET', path: 'profile' },
      { method: 'PUT', path: 'profile/name' },
      { method: 'PUT', path: 'profile/privacy' },
    ])('answer 401 to $method $path without a session', ({ method, path }) =>
      Effect.gen(function* () {
        const response = yield* request(yield* signedOutDevice, path, {
          method,
          headers: { 'content-type': 'application/json' },
          body: method === 'GET' ? undefined : '{"name":"Jan","privateProfile":true}',
        })

        expect(response.status).toBe(401)
      }),
    )
  })
})
