import type { Email } from '@inzpro/domain/common/email'
import type { UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class StaffAccessReader extends Context.Service<
  StaffAccessReader,
  {
    readonly findAccess: (
      userId: UserId,
    ) => Effect.Effect<Option.Option<UserAccess>, InfrastructureError>
    readonly findAccountIdByEmail: (
      email: Email,
    ) => Effect.Effect<Option.Option<UserId>, InfrastructureError>
    readonly hasAdmin: Effect.Effect<boolean, InfrastructureError>
    readonly hasOtherAdmin: (userId: UserId) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/staff/StaffAccessReader') {}
