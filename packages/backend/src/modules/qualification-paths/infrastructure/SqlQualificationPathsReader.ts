import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { QualificationPathsReader } from '~backend/modules/qualification-paths/application/QualificationPathsReader.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeQualificationPathStatements } from './QualificationPathsStatements.js'

export const layer = Layer.effect(
  QualificationPathsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQualificationPathStatements(sql)

    return QualificationPathsReader.of({
      specializations: Effect.fn('QualificationPathsReader.specializations')(function* (req) {
        return yield* statements.paginateSpecializations(undefined, req)
      }, InfrastructureError.wrap('QualificationPathsReader')),
      kinds: Effect.fn('QualificationPathsReader.kinds')(function* (specializationId, req) {
        return yield* statements.paginateKinds({ specializationId }, req)
      }, InfrastructureError.wrap('QualificationPathsReader')),
      scopes: Effect.fn('QualificationPathsReader.scopes')(function* (
        specializationId,
        kindId,
        req,
      ) {
        const page = yield* statements.paginateScopes({ specializationId, kindId }, req)

        return mapCursorPage(page, ({ id, code, name }) => ({ id, code, name }))
      }, InfrastructureError.wrap('QualificationPathsReader')),
      pathIds: Effect.fn('QualificationPathsReader.pathIds')(function* (after, limit) {
        const rows = yield* statements.findPathIds({ after, limit })

        return rows.map(({ id }) => id)
      }, InfrastructureError.wrap('QualificationPathsReader')),
      resolve: Effect.fn('QualificationPathsReader.resolve')(
        selection => statements.resolve(selection),
        InfrastructureError.wrap('QualificationPathsReader'),
      ),
    })
  }),
)
