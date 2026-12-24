import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { QualificationCatalogueReader } from '../../application/ports/QualificationCatalogueReader.js'
import { makeQualificationCatalogueStatements } from './QualificationCatalogueStatements.js'

const wrap = InfrastructureError.wrap('QualificationCatalogueReader')

export const layer = Layer.effect(
  QualificationCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQualificationCatalogueStatements(sql)

    return QualificationCatalogueReader.of({
      specializations: Effect.fn('SqlQualificationCatalogueReader.specializations')(
        page => statements.paginateSpecializations(undefined, page),
        wrap,
      ),
      kinds: Effect.fn('SqlQualificationCatalogueReader.kinds')(
        (specializationId, page) => statements.paginateKinds({ specializationId }, page),
        wrap,
      ),
      scopes: Effect.fn('SqlQualificationCatalogueReader.scopes')(function* (
        specializationId,
        kindId,
        request,
      ) {
        const page = yield* statements.paginateScopes({ specializationId, kindId }, request)

        return mapCursorPage(page, ({ id, code, name }) => ({ id, code, name }))
      }, wrap),
      pathIds: Effect.fn('SqlQualificationCatalogueReader.pathIds')(function* (after, limit) {
        const rows = yield* statements.findPathIds({ after, limit })

        return rows.map(({ id }) => id)
      }, wrap),
      resolve: Effect.fn('SqlQualificationCatalogueReader.resolve')(
        selection => statements.resolve(selection),
        wrap,
      ),
    })
  }),
)
