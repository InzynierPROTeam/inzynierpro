import { Auth } from '@inzpro/auth'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Schema } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AccountRepository } from '../../application/ports/AccountRepository.js'
import { ProfileSettings } from '../../domain/UserProfile.js'

export const layer = Layer.effect(
  AccountRepository,
  Effect.gen(function* () {
    const auth = yield* Auth

    const updateUser = (userId: UserId, data: Partial<ProfileSettings>) =>
      Effect.tryPromise(async () =>
        (await auth.$context).internalAdapter.updateUser(userId, data),
      ).pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(ProfileSettings)),
        InfrastructureError.wrap('AccountRepository'),
      )

    return AccountRepository.of({
      rename: Effect.fn('Identity.AuthAccountRepository.rename')((userId, name) =>
        updateUser(userId, { name }),
      ),
      setPrivacy: Effect.fn('Identity.AuthAccountRepository.setPrivacy')((userId, privateProfile) =>
        updateUser(userId, { privateProfile }),
      ),
    })
  }),
)
