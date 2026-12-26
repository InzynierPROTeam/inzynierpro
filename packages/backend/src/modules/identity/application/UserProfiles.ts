import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { UserProfile } from '../domain/UserProfile.js'
import { ProfileReader } from './ports/ProfileReader.js'

export class UserProfiles extends Context.Service<
  UserProfiles,
  {
    readonly findProfile: (
      userId: UserId,
    ) => Effect.Effect<Option.Option<UserProfile>, InfrastructureError>
  }
>()('backend/identity/UserProfiles') {
  static readonly layer = Layer.effect(
    UserProfiles,
    Effect.gen(function* () {
      const profileReader = yield* ProfileReader

      return UserProfiles.of({
        findProfile: Effect.fn('Identity.UserProfiles.findProfile')(userId =>
          profileReader.findProfile(userId),
        ),
      })
    }),
  )
}
