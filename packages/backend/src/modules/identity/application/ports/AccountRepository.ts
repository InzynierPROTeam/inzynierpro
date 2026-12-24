import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ProfileName } from '@inzpro/domain/modules/profiles/profile'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ProfileSettings } from '../../domain/UserProfile.js'

export class AccountRepository extends Context.Service<
  AccountRepository,
  {
    readonly rename: (
      userId: UserId,
      name: ProfileName,
    ) => Effect.Effect<ProfileSettings, InfrastructureError>
    readonly setPrivacy: (
      userId: UserId,
      privateProfile: boolean,
    ) => Effect.Effect<ProfileSettings, InfrastructureError>
  }
>()('backend/identity/AccountRepository') {}
