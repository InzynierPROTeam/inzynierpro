import { Context, type Effect, type Option, type Redacted } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { StoredAccessToken } from '../../domain/AccessTokenPolicy.js'

export class AccessTokenReader extends Context.Service<
  AccessTokenReader,
  {
    readonly findByToken: (
      token: Redacted.Redacted,
    ) => Effect.Effect<Option.Option<StoredAccessToken>, InfrastructureError>
  }
>()('backend/identity/AccessTokenReader') {}
