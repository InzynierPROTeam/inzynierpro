import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { type CursorPageRequest, mapCursorPage } from '~backend/database/CursorPagination.js'
import type { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import { type SessionCandidate } from '~backend/modules/written-study/domain/StudySessionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeFavoriteStatements } from './FavoritesStatements.js'
import { type CandidateRow } from './MaterialStatements.js'

type FavoritesReader = Pick<
  StudyReader['Service'],
  'favoriteQuestions' | 'favoriteQuestionCount' | 'favoriteCandidates'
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

export const writtenFavoritesReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeFavoriteStatements(sql)

  return {
    favoriteQuestions: Effect.fn('StudyReader.favoriteQuestions')(function* (
      userId: UserId,
      pathId: QualificationPathId,
      documentId: Option.Option<ReferenceDocumentId>,
      request: CursorPageRequest,
    ) {
      const page = yield* statements.paginateFavorites({ userId, pathId, documentId }, request)

      return mapCursorPage(page, row => ({
        questionId: row.questionId,
        body: row.body,
        document: {
          id: row.documentId,
          abbreviation: row.documentAbbreviation,
          title: row.documentTitle,
        },
        hasNote: row.hasNote,
      }))
    }, InfrastructureError.wrap('StudyReader')),
    favoriteQuestionCount: Effect.fn('StudyReader.favoriteQuestionCount')(function* (
      userId,
      pathId,
      documentId,
    ) {
      const { favoriteQuestionCount } = yield* statements.countFavorites({
        userId,
        pathId,
        documentId,
      })

      return favoriteQuestionCount
    }, InfrastructureError.wrap('StudyReader')),
    favoriteCandidates: Effect.fn('StudyReader.favoriteCandidates')(function* (
      userId,
      pathId,
      documentId,
      limit,
    ) {
      return toCandidates(yield* statements.findCandidates({ userId, pathId, documentId, limit }))
    }, InfrastructureError.wrap('StudyReader')),
  } satisfies FavoritesReader
})
