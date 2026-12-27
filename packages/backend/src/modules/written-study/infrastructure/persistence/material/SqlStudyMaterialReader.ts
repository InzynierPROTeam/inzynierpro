import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudyMaterialReader } from '../../../application/ports/StudyMaterialReader.js'
import { toCandidates } from '../CandidateStatements.js'
import { makeMaterialReadStatements } from './MaterialReadStatements.js'

export const layer = Layer.effect(
  StudyMaterialReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeMaterialReadStatements(sql)

    return StudyMaterialReader.of({
      learningRound: Effect.fn('WrittenStudy.SqlStudyMaterialReader.learningRound')(
        (userId, pathId) => statements.findLearningRound({ userId, pathId }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      documents: Effect.fn('WrittenStudy.SqlStudyMaterialReader.documents')(function* (
        userId,
        pathId,
        round,
        request,
      ) {
        const page = yield* statements.paginateDocuments({ userId, pathId, round }, request)

        return mapCursorPage(page, ({ position: _position, ...pool }) => pool)
      }, InfrastructureError.wrap('StudyMaterialReader')),
      documentQuestions: Effect.fn('WrittenStudy.SqlStudyMaterialReader.documentQuestions')(
        (userId, pathId, documentId, request) =>
          statements.paginateDocumentQuestions({ userId, pathId, documentId }, request),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      document: Effect.fn('WrittenStudy.SqlStudyMaterialReader.document')(
        (userId, pathId, round, documentId) =>
          statements.findDocument({ userId, pathId, round, documentId }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      nextDocument: Effect.fn('WrittenStudy.SqlStudyMaterialReader.nextDocument')(
        (userId, pathId, continuation) =>
          statements.findNextDocument({ userId, pathId, ...continuation }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      pathDocument: Effect.fn('WrittenStudy.SqlStudyMaterialReader.pathDocument')(
        (userId, pathId, documentId) => statements.findPathDocument({ userId, pathId, documentId }),
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
      isPathQuestion: Effect.fn('WrittenStudy.SqlStudyMaterialReader.isPathQuestion')(function* (
        userId,
        pathId,
        questionId,
      ) {
        const { isOnPath } = yield* statements.findPathPresence({ userId, pathId, questionId })

        return isOnPath
      }, InfrastructureError.wrap('StudyMaterialReader')),
      sessionCandidates: Effect.fn('WrittenStudy.SqlStudyMaterialReader.sessionCandidates')(
        function* (userId, pathId, round, documentId, selection, limit) {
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
        },
        InfrastructureError.wrap('StudyMaterialReader'),
      ),
    })
  }),
)
