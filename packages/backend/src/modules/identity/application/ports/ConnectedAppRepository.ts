import type { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class ConnectedAppRepository extends Context.Service<
  ConnectedAppRepository,
  {
    readonly removeGrant: (
      userId: UserId,
      clientId: OauthClientKey,
    ) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/identity/ConnectedAppRepository') {}
