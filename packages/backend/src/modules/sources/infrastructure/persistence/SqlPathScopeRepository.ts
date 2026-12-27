import { PathDocumentPosition } from '@inzpro/domain/modules/learning-content/reference-document'
import { Array, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PathScopeRepository } from '../../application/ports/PathScopeRepository.js'
import { makePathScopeWriteStatements } from './PathScopeWriteStatements.js'

export const layer = Layer.effect(
  PathScopeRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePathScopeWriteStatements(sql)

    return PathScopeRepository.of({
      lock: Effect.fn('Sources.SqlPathScopeRepository.lock')(
        pathId => statements.lockVersions(pathId),
        InfrastructureError.wrap('PathScopeRepository'),
      ),
      register: Effect.fn('Sources.SqlPathScopeRepository.register')(function* (
        pathId,
        documentIds,
      ) {
        if (!Array.isReadonlyArrayNonEmpty(documentIds)) {
          return []
        }

        const rows = yield* statements.registerDocuments(
          Array.map(documentIds, documentId => ({ qualificationPathId: pathId, documentId })),
        )

        return rows.map(row => row.documentId)
      }, InfrastructureError.wrap('PathScopeRepository')),
      addVersion: Effect.fn('Sources.SqlPathScopeRepository.addVersion')(function* ({
        pathId,
        label,
        actsLabel,
        standardsLabel,
        previousVersionId,
        sessions,
        documents,
      }) {
        const { id } = yield* statements.createVersion({
          qualificationPathId: pathId,
          label,
          actsLabel,
          standardsLabel,
          previousVersionId,
        })

        if (Array.isReadonlyArrayNonEmpty(sessions)) {
          yield* statements.addVersionSessions(
            Array.map(sessions, ({ sessionId, listKind }) => ({
              scopeVersionId: id,
              examSessionId: sessionId,
              listKind,
            })),
          )
        }

        if (Array.isReadonlyArrayNonEmpty(documents)) {
          yield* statements.addVersionDocuments(
            Array.map(documents, (document, index) => ({
              ...document,
              scopeVersionId: id,
              qualificationPathId: pathId,
              position: PathDocumentPosition.make(index + 1),
            })),
          )
        }

        return { id }
      }, InfrastructureError.wrap('PathScopeRepository')),
      reorder: Effect.fn('Sources.SqlPathScopeRepository.reorder')(
        (pathId, documentIds) => statements.reorderDocuments({ pathId, documentIds }),
        InfrastructureError.wrap('PathScopeRepository'),
      ),
    })
  }),
)
