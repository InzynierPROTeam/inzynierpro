import { regularStudySession } from '@inzpro/domain/modules/learning/study-session'
import { Array as Arr, Effect, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import type { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'
import {
  type SessionQuestion,
  type SessionQuestionResult,
} from '~backend/modules/written-study/domain/StudySessionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  makeSessionStatements,
  type sessionQuestionResult,
  type SessionQuestionRow,
} from './SessionStatements.js'

type SessionReader = Pick<
  StudyReader['Service'],
  | 'unfinishedSession'
  | 'latestSession'
  | 'latestUnfinishedSession'
  | 'session'
  | 'sessionQuestion'
  | 'nextOpenPosition'
  | 'sessionResultCounts'
  | 'sessionResults'
>

const toSessionQuestionResult = (
  row: typeof sessionQuestionResult.Result.Type,
): SessionQuestionResult => ({
  position: row.position,
  answer:
    row.isCorrect === null || row.isAssisted === null
      ? Option.none()
      : Option.some({ isCorrect: row.isCorrect, isAssisted: row.isAssisted }),
  isWithdrawn: row.isWithdrawn,
})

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
    note:
      first.noteText === null ||
      first.noteUpdatedAt === null ||
      first.noteRefersToEarlierWording === null
        ? Option.none()
        : Option.some({
            text: first.noteText,
            updatedAt: first.noteUpdatedAt,
            refersToEarlierWording: first.noteRefersToEarlierWording,
          }),
    explanationOpenedAt: first.explanationOpenedAt,
    noteOpenedAt: first.noteOpenedAt,
    answer:
      first.submittedAnswerId === null ||
      first.submittedIsCorrect === null ||
      first.submittedIsAssisted === null ||
      first.submittedAt === null
        ? Option.none()
        : Option.some({
            answerId: first.submittedAnswerId,
            isCorrect: first.submittedIsCorrect,
            isAssisted: first.submittedIsAssisted,
            answeredAt: first.submittedAt,
          }),
  }))

export const writtenSessionReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeSessionStatements(sql)

  return {
    unfinishedSession: Effect.fn('StudyReader.unfinishedSession')(
      (userId, pathId, kind, documentId) =>
        statements.findUnfinished({ userId, pathId, kind, documentId }),
      InfrastructureError.wrap('StudyReader'),
    ),
    latestSession: Effect.fn('StudyReader.latestSession')(
      (userId, pathId, documentId) =>
        statements.findLatest({ userId, pathId, kind: regularStudySession, documentId }),
      InfrastructureError.wrap('StudyReader'),
    ),
    latestUnfinishedSession: Effect.fn('StudyReader.latestUnfinishedSession')(
      (userId, pathId) =>
        statements.findLatestUnfinished({ userId, pathId, kind: regularStudySession }),
      InfrastructureError.wrap('StudyReader'),
    ),
    session: Effect.fn('StudyReader.session')(
      (userId, pathId, sessionId) => statements.findSession({ userId, pathId, sessionId }),
      InfrastructureError.wrap('StudyReader'),
    ),
    sessionQuestion: Effect.fn('StudyReader.sessionQuestion')(function* (
      userId,
      pathId,
      sessionId,
      position,
    ) {
      return toSessionQuestion(
        yield* statements.findQuestion({ userId, pathId, sessionId, position }),
      )
    }, InfrastructureError.wrap('StudyReader')),
    nextOpenPosition: Effect.fn('StudyReader.nextOpenPosition')(function* (sessionId, position) {
      const found = yield* statements.findNextOpenPosition({ sessionId, position })

      return Option.map(found, ({ position: next }) => next)
    }, InfrastructureError.wrap('StudyReader')),
    sessionResultCounts: Effect.fn('StudyReader.sessionResultCounts')(
      sessionId => statements.findResultCounts(sessionId),
      InfrastructureError.wrap('StudyReader'),
    ),
    sessionResults: Effect.fn('StudyReader.sessionResults')(function* (
      userId,
      pathId,
      sessionId,
      req,
    ) {
      const page = yield* statements.paginateResults({ userId, pathId, sessionId }, req)

      return mapCursorPage(page, toSessionQuestionResult)
    }, InfrastructureError.wrap('StudyReader')),
  } satisfies SessionReader
})
