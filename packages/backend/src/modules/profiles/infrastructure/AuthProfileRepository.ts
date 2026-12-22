import { Auth } from '@inzpro/auth'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Schema } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ProfileRepository } from '../application/ProfileRepository.js'
import { ProfileSettings } from '../domain/ProfileModel.js'

export const layer = Layer.effect(
  ProfileRepository,
  Effect.gen(function* () {
    const auth = yield* Auth

    const updateUser = (userId: UserId, data: Partial<ProfileSettings>) =>
      Effect.tryPromise(async () =>
        (await auth.$context).internalAdapter.updateUser(userId, data),
      ).pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(ProfileSettings)),
        InfrastructureError.wrap('ProfileRepository'),
      )

    return ProfileRepository.of({
      rename: Effect.fn('ProfileRepository.rename')((userId, name) => updateUser(userId, { name })),
      setPrivacy: Effect.fn('ProfileRepository.setPrivacy')((userId, privateProfile) =>
        updateUser(userId, { privateProfile }),
      ),
    })
  }),
)
