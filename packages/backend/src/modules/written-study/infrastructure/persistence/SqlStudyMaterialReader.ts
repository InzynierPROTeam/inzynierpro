import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudyMaterialReader } from '../../application/ports/StudyMaterialReader.js'
import { toCandidates } from './CandidateStatements.js'
import { makeMaterialReadStatements } from './MaterialReadStatements.js'

export const layer = Layer.effect(
  StudyMaterialReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeMaterialReadStatements(sql)

    return StudyMaterialReader.of({
      learningRound: Effect.fn('SqlStudyMaterialReader.learningRound')(
        (userId, pathId) => statements.findLearningRound({ userId, pathId }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      documents: Effect.fn('SqlStudyMaterialReader.documents')(function* (
        userId,
        pathId,
        round,
        request,
      ) {
        const page = yield* statements.paginateDocuments({ userId, pathId, round }, request)

        return mapCursorPage(page, ({ position: _position, ...pool }) => pool)
      }, InfrastructureError.wrap('StudyMaterialReader')),
      documentQuestions: Effect.fn('SqlStudyMaterialReader.documentQuestions')(
        (userId, pathId, documentId, request) =>
          statements.paginateDocumentQuestions({ userId, pathId, documentId }, request),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      document: Effect.fn('SqlStudyMaterialReader.document')(
        (userId, pathId, round, documentId) =>
          statements.findDocument({ userId, pathId, round, documentId }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      nextDocument: Effect.fn('SqlStudyMaterialReader.nextDocument')(
        (userId, pathId, continuation) =>
          statements.findNextDocument({ userId, pathId, ...continuation }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      pathDocument: Effect.fn('SqlStudyMaterialReader.pathDocument')(
        (pathId, documentId) => statements.findPathDocument({ pathId, documentId }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      isPathQuestion: Effect.fn('SqlStudyMaterialReader.isPathQuestion')(function* (
        pathId,
        questionId,
      ) {
        const { isOnPath } = yield* statements.findPathPresence({ pathId, questionId })

        return isOnPath
      }, InfrastructureError.wrap('StudyMaterialReader')),
      sessionCandidates: Effect.fn('SqlStudyMaterialReader.sessionCandidates')(function* (
        userId,
        pathId,
        round,
        documentId,
        selection,
        limit,
      ) {
        return toCandidates(
          yield* statements.findSessionCandidates({
            userId,
            pathId,
            round,
            documentId,
            selection,
            limit,
          }),
        )
      }, InfrastructureError.wrap('StudyMaterialReader')),
    })
  }),
)
