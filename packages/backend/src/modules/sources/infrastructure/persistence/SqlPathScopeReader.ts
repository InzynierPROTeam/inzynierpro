import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PathScopeReader } from '../../application/ports/PathScopeReader.js'
import { makePathScopeReadStatements } from './PathScopeReadStatements.js'

export const layer = Layer.effect(
  PathScopeReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePathScopeReadStatements(sql)

    return PathScopeReader.of({
      documents: Effect.fn('Sources.SqlPathScopeReader.documents')(
        pathId => statements.findDocuments(pathId),
        InfrastructureError.wrap('PathScopeReader'),
      ),
      versions: Effect.fn('Sources.SqlPathScopeReader.versions')(function* (pathId) {
        const versions = yield* statements.findVersions(pathId)
        const listed = yield* statements.findListedDocuments(pathId)

        return versions.map(version => ({
          ...version,
          documents: listed
            .filter(document => document.version === version.version)
            .map(({ version: _version, ...document }) => document),
        }))
      }, InfrastructureError.wrap('PathScopeReader')),
      applying: Effect.fn('Sources.SqlPathScopeReader.applying')(
        (pathId, sessionId) => statements.findApplyingDocuments({ pathId, sessionId }),
        InfrastructureError.wrap('PathScopeReader'),
      ),
      appliedVersion: Effect.fn('Sources.SqlPathScopeReader.appliedVersion')(function* (
        pathId,
        sessionId,
      ) {
        const version = yield* statements.findAppliedVersion({ pathId, sessionId })

        if (Option.isNone(version)) {
          return Option.none()
        }

        const sessions = yield* statements.findVersionSessions(version.value.id)

        return Option.some({ ...version.value, sessions })
      }, InfrastructureError.wrap('PathScopeReader')),
      studiedBy: Effect.fn('Sources.SqlPathScopeReader.studiedBy')(
        (userId, pathId) => statements.findStudiedScope({ userId, pathId }),
        InfrastructureError.wrap('PathScopeReader'),
      ),
    })
  }),
)
