import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ConnectedAppRepository } from '../../application/ports/ConnectedAppRepository.js'
import { makeConnectedAppStatements } from './ConnectedAppStatements.js'

export const layer = Layer.effect(
  ConnectedAppRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeConnectedAppStatements(sql)

    return ConnectedAppRepository.of({
      removeGrant: Effect.fn('Identity.SqlConnectedAppRepository.removeGrant')(function* (
        userId,
        clientId,
      ) {
        const grant = { userId, clientId }

        yield* statements.deleteAccessTokens(grant)
        yield* statements.deleteRefreshTokens(grant)

        return Arr.isReadonlyArrayNonEmpty(yield* statements.deleteConsents(grant))
      }, InfrastructureError.wrap('ConnectedAppRepository')),
    })
  }),
)
