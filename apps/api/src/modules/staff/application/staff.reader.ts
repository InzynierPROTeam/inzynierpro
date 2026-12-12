import type { Email } from '@inzpro/domain/common/email'
import { type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect, type Option } from 'effect'

import type { StaffReadError } from './errors.js'

export class StaffReader extends Context.Service<
  StaffReader,
  {
    readonly accessOf: (userId: UserId) => Effect.Effect<UserAccess, StaffReadError>
    readonly accountIdByEmail: (
      email: Email,
    ) => Effect.Effect<Option.Option<UserId>, StaffReadError>
    readonly hasAdmin: Effect.Effect<boolean, StaffReadError>
    readonly hasOtherAdmin: (userId: UserId) => Effect.Effect<boolean, StaffReadError>
  }
>()('api/modules/staff/StaffReader') {}
