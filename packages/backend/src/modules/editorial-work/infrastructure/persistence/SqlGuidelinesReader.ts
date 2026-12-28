import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { GuidelinesReader } from '../../application/ports/GuidelinesReader.js'
import { makeGuidelinesReadStatements } from './GuidelinesReadStatements.js'

export const layer = Layer.effect(
  GuidelinesReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeGuidelinesReadStatements(sql)

    const findLatest = statements.findLatest(undefined)

    return GuidelinesReader.of({
      findPage: Effect.fn('EditorialWork.SqlGuidelinesReader.findPage')(function* (page) {
        return yield* statements.paginate(undefined, page)
      }, InfrastructureError.wrap('GuidelinesReader')),
      findLatest: findLatest.pipe(
        InfrastructureError.wrap('GuidelinesReader'),
        Effect.withSpan('EditorialWork.SqlGuidelinesReader.findLatest'),
      ),
      find: Effect.fn('EditorialWork.SqlGuidelinesReader.find')(function* (number) {
        return yield* statements.find(number)
      }, InfrastructureError.wrap('GuidelinesReader')),
    })
  }),
)
