import { Auth } from '@inzpro/auth'
import { Effect, Layer, Schedule } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AccountSessions } from '../application/AccountSessionsService.js'

const briefRetries = { times: 2, schedule: Schedule.spaced('100 millis') }

export const layer = Layer.effect(
  AccountSessions,
  Effect.gen(function* () {
    const auth = yield* Auth

    return AccountSessions.of({
      revokeAll: Effect.fn('AccountSessions.revokeAll')(userId =>
        Effect.tryPromise({
          try: async () => (await auth.$context).internalAdapter.deleteUserSessions(userId),
          catch: cause => new InfrastructureError({ service: 'AccountSessions', cause }),
        }).pipe(Effect.retry(briefRetries)),
      ),
    })
  }),
)
