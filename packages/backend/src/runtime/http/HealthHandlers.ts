import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const layer = HttpApiBuilder.group(ServerApi, 'HealthCheck', handlers =>
  handlers.handle('CheckHealth', () => Effect.succeed({ status: 'ok' } as const)),
)
