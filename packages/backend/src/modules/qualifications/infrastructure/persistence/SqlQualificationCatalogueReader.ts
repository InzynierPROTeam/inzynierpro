import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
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
      specializations: Effect.fn('Qualifications.SqlQualificationCatalogueReader.specializations')(
        page => statements.paginateSpecializations(undefined, page),
        wrap,
      ),
      kinds: Effect.fn('Qualifications.SqlQualificationCatalogueReader.kinds')(
        (specializationId, page) => statements.paginateKinds({ specializationId }, page),
        wrap,
      ),
      scopes: Effect.fn('Qualifications.SqlQualificationCatalogueReader.scopes')(function* (
        specializationId,
        kindId,
        request,
      ) {
        const page = yield* statements.paginateScopes({ specializationId, kindId }, request)

        return mapCursorPage(page, ({ id, code, name }) => ({ id, code, name }))
      }, wrap),
      pathIds: Effect.fn('Qualifications.SqlQualificationCatalogueReader.pathIds')(function* (
        after,
        limit,
      ) {
        const rows = yield* statements.findPathIds({ after, limit })

        return rows.map(({ id }) => id)
      }, wrap),
      resolve: Effect.fn('Qualifications.SqlQualificationCatalogueReader.resolve')(
        selection => statements.resolve(selection),
        wrap,
      ),
    })
  }),
)
