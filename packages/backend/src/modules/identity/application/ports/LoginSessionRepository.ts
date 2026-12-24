import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class LoginSessionRepository extends Context.Service<
  LoginSessionRepository,
  {
    readonly revokeAll: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/identity/LoginSessionRepository') {}
