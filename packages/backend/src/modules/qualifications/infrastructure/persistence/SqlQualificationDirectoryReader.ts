import { Effect, Layer } from 'effect'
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
    const findPaths = statements.findPaths()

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
