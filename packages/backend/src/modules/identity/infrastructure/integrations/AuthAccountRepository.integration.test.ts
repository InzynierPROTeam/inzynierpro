import { expect } from '@effect/vitest'
import { ProfileName } from '@inzpro/domain/modules/profiles/profile'
import { Effect, Layer } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { AccountRepository } from '../../application/ports/AccountRepository.js'
import { authOnTestServices } from '../../testing/AuthOnTestServices.js'
import { currentSession } from '../../testing/Devices.js'
import * as AuthAccountRepository from './AuthAccountRepository.js'

integration('AuthAccountRepository', shared => {
  shared.layer(AuthAccountRepository.layer.pipe(Layer.provide(authOnTestServices)))(it => {
    it.effect('changes one account, and its signed-in session shows the change at once', () =>
      Effect.gen(function* () {
        const accountRepository = yield* AccountRepository
        const owner = yield* signedInVisitor
        const stranger = yield* signedInVisitor
        const strangerBefore = yield* currentSession(stranger)

        expect(yield* accountRepository.setPrivacy(owner.userId, true)).toMatchObject({
          privateProfile: true,
        })
        expect(
          yield* accountRepository.rename(owner.userId, ProfileName.make('Jan Kowalski')),
        ).toEqual({ name: 'Jan Kowalski', privateProfile: true })

        expect(yield* currentSession(owner)).toMatchObject({ user: { name: 'Jan Kowalski' } })
        expect(yield* currentSession(stranger)).toEqual(strangerBefore)
      }),
    )
  })
})
