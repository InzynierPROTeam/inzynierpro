import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudySessionReader } from '../../application/ports/StudySessionReader.js'
import type { SessionQuestion } from '../../domain/StudySession.js'
import { makeSessionReadStatements, type SessionQuestionRow } from './SessionReadStatements.js'

const toSessionQuestion = (
  rows: ReadonlyArray<SessionQuestionRow>,
): Option.Option<SessionQuestion> =>
  Option.map(Arr.head(rows), first => ({
    sessionId: first.sessionId,
    position: first.position,
    questionId: first.questionId,
    questionRevisionId: first.questionRevisionId,
    body: first.body,
    explanation: first.explanation,
    answers: rows.map(row => ({
      id: row.answerId,
      text: row.answerText,
      isCorrect: row.answerIsCorrect,
    })),
    isWithdrawn: first.isWithdrawn,
    isFavorite: first.isFavorite,
    note: Option.all({
      text: Option.fromNullOr(first.noteText),
      updatedAt: Option.fromNullOr(first.noteUpdatedAt),
      refersToEarlierWording: Option.fromNullOr(first.noteRefersToEarlierWording),
    }),
    explanationOpenedAt: first.explanationOpenedAt,
    noteOpenedAt: first.noteOpenedAt,
    answer: Option.all({
      answerId: Option.fromNullOr(first.submittedAnswerId),
      isCorrect: Option.fromNullOr(first.submittedIsCorrect),
      isAssisted: Option.fromNullOr(first.submittedIsAssisted),
      answeredAt: Option.fromNullOr(first.submittedAt),
    }),
  }))

export const layer = Layer.effect(
  StudySessionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeSessionReadStatements(sql)

    return StudySessionReader.of({
      find: Effect.fn('SqlStudySessionReader.find')(
        key => statements.findSession(key),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      stored: Effect.fn('SqlStudySessionReader.stored')(
        sessionId => statements.findStored(sessionId),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      unfinished: Effect.fn('SqlStudySessionReader.unfinished')(
        (userId, pathId, kind, documentId) =>
          statements.findUnfinished({ userId, pathId, kind, documentId }),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      latest: Effect.fn('SqlStudySessionReader.latest')(
        (userId, pathId, kind, documentId) =>
          statements.findLatest({ userId, pathId, kind, documentId }),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      latestUnfinished: Effect.fn('SqlStudySessionReader.latestUnfinished')(
        (userId, pathId, kind) => statements.findLatestUnfinished({ userId, pathId, kind }),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      question: Effect.fn('SqlStudySessionReader.question')(function* (key, position) {
        return toSessionQuestion(yield* statements.findQuestion({ ...key, position }))
      }, InfrastructureError.wrap('StudySessionReader')),
      results: Effect.fn('SqlStudySessionReader.results')(function* (key, request) {
        const page = yield* statements.paginateResults(key, request)

        return mapCursorPage(page, ({ position, isCorrect, isAssisted, isWithdrawn }) => ({
          position,
          answer: Option.all({
            isCorrect: Option.fromNullOr(isCorrect),
            isAssisted: Option.fromNullOr(isAssisted),
          }),
          isWithdrawn,
        }))
      }, InfrastructureError.wrap('StudySessionReader')),
      resultCounts: Effect.fn('SqlStudySessionReader.resultCounts')(
        sessionId => statements.findResultCounts(sessionId),
        InfrastructureError.wrap('StudySessionReader'),
      ),
    })
  }),
)
