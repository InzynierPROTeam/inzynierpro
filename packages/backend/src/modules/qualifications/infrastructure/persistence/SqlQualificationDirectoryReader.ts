import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { QualificationDirectoryReader } from '../../application/ports/QualificationDirectoryReader.js'
import { makeQualificationDirectoryStatements } from './QualificationDirectoryStatements.js'

export const layer = Layer.effect(
  QualificationDirectoryReader,
  Effect.gen(function* () {
    const statements = makeQualificationDirectoryStatements(yield* SqlClient.SqlClient)
    const wrap = InfrastructureError.wrap('QualificationDirectoryReader')

    const findChambers = statements.findChambers()
    const findSessions = statements.findSessions()

    const findPaths = Effect.map(statements.findPaths(), rows =>
      rows.map(row => ({
        id: row.id,
        name: row.name,
        generalChamberId: row.generalChamberId,
        specialization: {
          code: row.specializationCode,
          name: row.specializationName,
          description: Option.getOrNull(row.specializationDescription),
        },
        kind: { code: row.kindCode, name: row.kindName },
        scope: { code: row.scopeCode, name: row.scopeName },
      })),
    )

    return QualificationDirectoryReader.of({
      chambers: findChambers.pipe(
        wrap,
        Effect.withSpan('Qualifications.SqlQualificationDirectoryReader.chambers'),
      ),
      sessions: findSessions.pipe(
        wrap,
        Effect.withSpan('Qualifications.SqlQualificationDirectoryReader.sessions'),
      ),
      paths: findPaths.pipe(
        wrap,
        Effect.withSpan('Qualifications.SqlQualificationDirectoryReader.paths'),
      ),
    })
  }),
)
