import type { Email } from '@inzpro/domain/common/email'
import { type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect, type Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class StaffReader extends Context.Service<
  StaffReader,
  {
    readonly accessOf: (userId: UserId) => Effect.Effect<UserAccess, InfrastructureError>
    readonly accountIdByEmail: (
      email: Email,
    ) => Effect.Effect<Option.Option<UserId>, InfrastructureError>
    readonly hasAdmin: Effect.Effect<boolean, InfrastructureError>
    readonly hasOtherAdmin: (userId: UserId) => Effect.Effect<boolean, InfrastructureError>
  }
>()('api/modules/staff/StaffReader') {}
