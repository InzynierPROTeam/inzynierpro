import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'

import { AccountRepository } from './ports/AccountRepository.js'
import * as SetProfilePrivacyCommand from './SetProfilePrivacyCommand.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')

describe('SetProfilePrivacyCommand', () => {
  it.effect.each([true, false])('stores privacy %s for the actor', privateProfile =>
    Effect.gen(function* () {
      expect(yield* SetProfilePrivacyCommand.execute({ userId, privateProfile })).toEqual({
        name: userId,
        privateProfile,
      })
    }).pipe(
      Effect.provide(
        Layer.mock(AccountRepository)({
          setPrivacy: (accountId, isPrivate) =>
            Effect.succeed({ name: accountId, privateProfile: isPrivate }),
        }),
      ),
    ),
  )
})
