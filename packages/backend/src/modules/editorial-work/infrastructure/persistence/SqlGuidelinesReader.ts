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

    return GuidelinesReader.of({
      findPage: Effect.fn('EditorialWork.SqlGuidelinesReader.findPage')(function* (kind, page) {
        return yield* statements.paginate(kind, page)
      }, InfrastructureError.wrap('GuidelinesReader')),
      findLatest: Effect.fn('EditorialWork.SqlGuidelinesReader.findLatest')(function* (kind) {
        return yield* statements.findLatest(kind)
      }, InfrastructureError.wrap('GuidelinesReader')),
      find: Effect.fn('EditorialWork.SqlGuidelinesReader.find')(function* (key) {
        return yield* statements.find(key)
      }, InfrastructureError.wrap('GuidelinesReader')),
    })
  }),
)
