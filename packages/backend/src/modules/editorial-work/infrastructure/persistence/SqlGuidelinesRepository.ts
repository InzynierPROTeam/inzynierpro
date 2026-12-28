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

    const findLatestNumber = statements.findLatestNumber(undefined)

    return GuidelinesRepository.of({
      latestNumber: findLatestNumber.pipe(
        Effect.map(Option.map(({ number }) => number)),
        InfrastructureError.wrap('GuidelinesRepository'),
        Effect.withSpan('EditorialWork.SqlGuidelinesRepository.latestNumber'),
      ),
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
