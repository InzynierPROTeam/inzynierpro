import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import type { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import { type DocumentQuestionPool } from '~backend/modules/written-study/domain/StudyDocumentModel.js'
import { type SessionCandidate } from '~backend/modules/written-study/domain/StudySessionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type CandidateRow,
  makeMaterialStatements,
  type PagedDocumentPool,
} from './MaterialStatements.js'

type MaterialReader = Pick<
  StudyReader['Service'],
  | 'learningRound'
  | 'documents'
  | 'documentQuestions'
  | 'nextDocument'
  | 'document'
  | 'pathDocument'
  | 'isPathQuestion'
  | 'sessionCandidates'
>

const toCandidates = (
  rows: ReadonlyArray<typeof CandidateRow.Type>,
): ReadonlyArray<SessionCandidate> => {
  const candidates = new Map<string, SessionCandidate & { answerIds: Array<QuestionAnswerId> }>()

  for (const row of rows) {
    const candidate = candidates.get(row.questionRevisionId) ?? {
      questionId: row.questionId,
      questionRevisionId: row.questionRevisionId,
      answerIds: [],
    }

    candidate.answerIds.push(row.answerId)
    candidates.set(row.questionRevisionId, candidate)
  }

  return [...candidates.values()]
}

const toDocumentPool = ({
  position: _position,
  ...pool
}: typeof PagedDocumentPool.Type): DocumentQuestionPool => pool

export const writtenMaterialReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeMaterialStatements(sql)

  return {
    learningRound: Effect.fn('StudyReader.learningRound')(
      (userId, pathId) => statements.findLearningRound({ userId, pathId }),
      InfrastructureError.wrap('StudyReader'),
    ),
    documents: Effect.fn('StudyReader.documents')(function* (userId, pathId, round, req) {
      const page = yield* statements.paginateDocuments({ userId, pathId, round }, req)

      return mapCursorPage(page, toDocumentPool)
    }, InfrastructureError.wrap('StudyReader')),
    documentQuestions: Effect.fn('StudyReader.documentQuestions')(function* (
      userId,
      pathId,
      documentId,
      req,
    ) {
      return yield* statements.paginateDocumentQuestions({ userId, pathId, documentId }, req)
    }, InfrastructureError.wrap('StudyReader')),
    nextDocument: Effect.fn('StudyReader.nextDocument')(
      (userId, pathId, { round, fromDocumentId, skipsStartDocument }) =>
        statements.findNextDocument({
          userId,
          pathId,
          round,
          fromDocumentId,
          skipsStartDocument,
        }),
      InfrastructureError.wrap('StudyReader'),
    ),
    document: Effect.fn('StudyReader.document')(
      (userId, pathId, round, documentId) =>
        statements.findDocument({ userId, pathId, round, documentId }),
      InfrastructureError.wrap('StudyReader'),
    ),
    pathDocument: Effect.fn('StudyReader.pathDocument')(
      (pathId, documentId) => statements.findPathDocument({ pathId, documentId }),
      InfrastructureError.wrap('StudyReader'),
    ),
    isPathQuestion: Effect.fn('StudyReader.isPathQuestion')(function* (pathId, questionId) {
      const { isOnPath } = yield* statements.findPathPresence({ pathId, questionId })

      return isOnPath
    }, InfrastructureError.wrap('StudyReader')),
    sessionCandidates: Effect.fn('StudyReader.sessionCandidates')(function* (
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
    }, InfrastructureError.wrap('StudyReader')),
  } satisfies MaterialReader
})
