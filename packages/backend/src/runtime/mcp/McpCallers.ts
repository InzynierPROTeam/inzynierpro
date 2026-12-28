import { Context, type Effect, type Option, type Redacted } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { CurrentStaff } from './CurrentStaff.js'

export class McpCallers extends Context.Service<
  McpCallers,
  {
    readonly findByToken: (
      token: Redacted.Redacted,
    ) => Effect.Effect<Option.Option<CurrentStaff['Service']>, InfrastructureError>
  }
>()('backend/runtime/mcp/McpCallers') {}
