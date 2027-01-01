import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { GuidelinesRepository } from '../../application/ports/GuidelinesRepository.js'
import { makeGuidelinesWriteStatements } from './GuidelinesWriteStatements.js'

export const layer = Layer.effect(
  GuidelinesRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeGuidelinesWriteStatements(sql)

    return GuidelinesRepository.of({
      latestNumber: Effect.fn('EditorialWork.SqlGuidelinesRepository.latestNumber')(function* (
        kind,
      ) {
        return Option.map(yield* statements.findLatestNumber(kind), ({ number }) => number)
      }, InfrastructureError.wrap('GuidelinesRepository')),
      add: Effect.fn('EditorialWork.SqlGuidelinesRepository.add')(function* (version) {
        const { id } = yield* statements.insert({
          ...version,
          authorId: Option.some(version.authorId),
        })

        return id
      }, InfrastructureError.wrap('GuidelinesRepository')),
    })
  }),
)
