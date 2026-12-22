import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect, type Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { UserProfile } from '../domain/ProfileModel.js'

export class ProfileReader extends Context.Service<
  ProfileReader,
  {
    readonly profile: (
      userId: UserId,
    ) => Effect.Effect<Option.Option<UserProfile>, InfrastructureError>
  }
>()('api/modules/profiles/ProfileReader') {}
