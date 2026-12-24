import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { UserProfile } from '../../domain/UserProfile.js'

export class ProfileReader extends Context.Service<
  ProfileReader,
  {
    readonly findProfile: (
      userId: UserId,
    ) => Effect.Effect<Option.Option<UserProfile>, InfrastructureError>
  }
>()('backend/identity/ProfileReader') {}
