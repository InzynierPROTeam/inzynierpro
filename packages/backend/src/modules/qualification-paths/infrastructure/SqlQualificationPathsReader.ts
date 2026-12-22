import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { toQualificationPathsReadError } from '~backend/modules/qualification-paths/application/Errors.js'
import { QualificationPathsReader } from '~backend/modules/qualification-paths/application/QualificationPathsReader.js'

import { makeQualificationPathStatements } from './QualificationPathsStatements.js'

export const layer = Layer.effect(
  QualificationPathsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQualificationPathStatements(sql)

    return QualificationPathsReader.of({
      specializations: Effect.fn('QualificationPathsReader.specializations')(function* (req) {
        return yield* statements.paginateSpecializations(undefined, req)
      }, toQualificationPathsReadError),
      kinds: Effect.fn('QualificationPathsReader.kinds')(function* (specializationId, req) {
        return yield* statements.paginateKinds({ specializationId }, req)
      }, toQualificationPathsReadError),
      scopes: Effect.fn('QualificationPathsReader.scopes')(function* (
        specializationId,
        kindId,
        req,
      ) {
        const page = yield* statements.paginateScopes({ specializationId, kindId }, req)

        return mapCursorPage(page, ({ id, code, name }) => ({ id, code, name }))
      }, toQualificationPathsReadError),
      pathIds: Effect.fn('QualificationPathsReader.pathIds')(function* (after, limit) {
        const rows = yield* statements.findPathIds({ after, limit })

        return rows.map(({ id }) => id)
      }, toQualificationPathsReadError),
      resolve: Effect.fn('QualificationPathsReader.resolve')(
        selection => statements.resolve(selection),
        toQualificationPathsReadError,
      ),
    })
  }),
)
