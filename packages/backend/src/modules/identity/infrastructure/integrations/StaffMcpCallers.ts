import { DateTime, Effect, Layer, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { McpCallers } from '~backend/runtime/mcp/McpCallers.js'

import { AccessTokenReader } from '../../application/ports/AccessTokenReader.js'
import * as AccessTokenPolicy from '../../domain/AccessTokenPolicy.js'

export const layer = Layer.effect(
  McpCallers,
  Effect.gen(function* () {
    const accessTokenReader = yield* AccessTokenReader
    const staffAccess = yield* StaffAccess

    return McpCallers.of({
      findByToken: Effect.fn('Identity.StaffMcpCallers.findByToken')(function* (token) {
        const stored = yield* accessTokenReader.findByToken(token)
        const now = yield* DateTime.now
        const userId = Option.flatMap(stored, found => AccessTokenPolicy.mcpUserOf(found, now))

        if (Option.isNone(userId)) {
          return Option.none()
        }

        const access = yield* staffAccess.accessOf(userId.value)

        const clientId = Option.flatMap(stored, token => Option.fromUndefinedOr(token.clientId))

        return Option.some({
          ...access,
          userId: userId.value,
          ...Option.match(clientId, { onNone: () => ({}), onSome: id => ({ clientId: id }) }),
        })
      }),
    })
  }),
)
