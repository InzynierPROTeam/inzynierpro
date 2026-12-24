import { Auth } from '@inzpro/auth'
import { Effect, Layer, Schedule } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { LoginSessionRepository } from '../../application/ports/LoginSessionRepository.js'

const briefRetries = { times: 2, schedule: Schedule.spaced('100 millis') }

export const layer = Layer.effect(
  LoginSessionRepository,
  Effect.gen(function* () {
    const auth = yield* Auth

    return LoginSessionRepository.of({
      revokeAll: Effect.fn('AuthLoginSessionRepository.revokeAll')(userId =>
        Effect.tryPromise({
          try: async () => (await auth.$context).internalAdapter.deleteUserSessions(userId),
          catch: cause => new InfrastructureError({ service: 'LoginSessionRepository', cause }),
        }).pipe(Effect.retry(briefRetries)),
      ),
    })
  }),
)
