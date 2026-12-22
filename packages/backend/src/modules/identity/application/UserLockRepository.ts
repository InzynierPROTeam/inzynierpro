import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'

import type { UserLockError } from './errors.js'

export class UserLockRepository extends Context.Service<
  UserLockRepository,
  { readonly lockUser: (userId: UserId) => Effect.Effect<void, UserLockError> }
>()('api/modules/identity/UserLockRepository') {}
