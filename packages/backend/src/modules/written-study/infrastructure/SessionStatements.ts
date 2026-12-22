import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  SessionQuestionPosition,
  StudySessionId,
  StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import {
  questionAnswers,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import { referenceDocuments } from '~backend/database/tables/sources.js'
import {
  writtenFavoriteQuestions,
  writtenQuestionNotes,
  writtenStudyAnswers,
  writtenStudySessionAnswerOptions,
  writtenStudySessionQuestions,
  writtenStudySessions,
} from '~backend/database/tables/written-study.js'
import { StudySession } from '~backend/modules/written-study/domain/StudySessionModel.js'

const sessions = writtenStudySessions.as('s')

const sessionQuestions = writtenStudySessionQuestions.as('sq')

const options = writtenStudySessionAnswerOptions.as('o')

const submissions = writtenStudyAnswers.as('sa')

const questions = writtenQuestions.as('q')

const revisions = questionRevisions.as('r')

const currentRevisions = questionRevisions.as('cr')

const noteRevisions = questionRevisions.as('nr')

const answers = questionAnswers.as('a')

const documents = referenceDocuments.as('d')

const favorites = writtenFavoriteQuestions.as('f')

const notes = writtenQuestionNotes.as('n')

const answeredCount = Table.expression(QuestionCount)`
  SELECT COUNT(*)::integer
  FROM ${submissions}
  WHERE ${submissions.studySessionId} = ${sessions.id}
`

const skippedCount = Table.expression(QuestionCount)`
  SELECT COUNT(*)::integer
  FROM ${sessionQuestions}
  JOIN ${revisions} ON ${revisions.id} = ${sessionQuestions.questionRevisionId}
  WHERE ${sessionQuestions.studySessionId} = ${sessions.id}
    AND ${revisions.withdrawnAt} < COALESCE(${sessions.endedAt}, 'infinity')
    AND NOT EXISTS (
      SELECT 1
      FROM ${submissions}
      WHERE ${submissions.studySessionId} = ${sessionQuestions.studySessionId}
        AND ${submissions.position} = ${sessionQuestions.position}
    )
`

const sessionDocument = Table.select({
  documentAbbreviation: documents.abbreviation,
  documentTitle: documents.title,
})

const latestSession = Table.select({
  ...sessions.pick('id', 'kind', 'documentId'),
  documentAbbreviation: documents.abbreviation,
  documentTitle: documents.title,
  goalVersion: sessions.userExamGoalVersion,
  ...sessions.pick('questionCount', 'currentPosition'),
  answeredCount,
  skippedCount,
  ...sessions.pick('createdAt', 'endedAt'),
})

const returnedSession = Table.select({
  ...writtenStudySessions.pick('id', 'kind', 'documentId'),
  goalVersion: writtenStudySessions.userExamGoalVersion,
  ...writtenStudySessions.pick('questionCount', 'currentPosition', 'createdAt', 'endedAt'),
})

const presentedQuestion = Table.select({
  sessionId: sessions.id,
  ...sessionQuestions.pick('position', 'questionId', 'questionRevisionId'),
  ...revisions.pick('body', 'explanation'),
  answerId: answers.id,
  answerText: answers.text,
  answerIsCorrect: answers.isCorrect,
  isWithdrawn: Table.expression(Schema.Boolean)`${revisions.withdrawnAt} IS NOT NULL`,
  ...sessionQuestions.pick('explanationOpenedAt', 'noteOpenedAt'),
  submittedAnswerId: Table.nullable(submissions.questionAnswerId),
  submittedIsCorrect: Table.nullable(submissions.isCorrect),
  submittedIsAssisted: Table.nullable(submissions.isAssisted),
  submittedAt: Table.nullable(submissions.createdAt),
})

const presentedNote = Table.select({
  noteText: Table.nullable(notes.body),
  noteUpdatedAt: Table.nullable(notes.updatedAt),
  noteRefersToEarlierWording: Table.expression(Schema.NullOr(Schema.Boolean))`CASE
    WHEN ${notes.userId} IS NOT NULL
    THEN COALESCE(${noteRevisions.substantiveRevisionId} <> ${currentRevisions.substantiveRevisionId}, false)
  END`,
})

const SessionQuestionRow = Schema.Struct({
  ...presentedQuestion.Result.fields,
  isFavorite: Schema.Boolean,
  ...presentedNote.Result.fields,
})

export type SessionQuestionRow = typeof SessionQuestionRow.Type

const openPosition = Table.select(sessionQuestions.pick('position'))

const resultCounts = Table.select({
  correct: Table.expression(
    QuestionCount,
  )`COUNT(*) FILTER (WHERE ${writtenStudyAnswers.isCorrect})::integer`,
  incorrect: Table.expression(
    QuestionCount,
  )`COUNT(*) FILTER (WHERE NOT ${writtenStudyAnswers.isCorrect})::integer`,
  assisted: Table.expression(
    QuestionCount,
  )`COUNT(*) FILTER (WHERE ${writtenStudyAnswers.isAssisted})::integer`,
})

export const sessionQuestionResult = Table.select({
  ...sessionQuestions.pick('position'),
  isCorrect: Table.nullable(submissions.isCorrect),
  isAssisted: Table.nullable(submissions.isAssisted),
  isWithdrawn: Table.expression(Schema.Boolean)`${revisions.withdrawnAt} IS NOT NULL`,
})

const openedExplanation = Table.select({
  openedAt: Table.expression(DateTimeUtc)`${writtenStudySessionQuestions.explanationOpenedAt}`,
})

const openedNote = Table.select({
  openedAt: Table.expression(DateTimeUtc)`${writtenStudySessionQuestions.noteOpenedAt}`,
})

const submittedAnswer = Table.select({
  answerId: writtenStudyAnswers.questionAnswerId,
  ...writtenStudyAnswers.pick('isCorrect', 'isAssisted'),
  answeredAt: writtenStudyAnswers.createdAt,
})

const PathSessions = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const PathSession = Schema.Struct({ ...PathSessions.fields, sessionId: StudySessionId })

const SessionPosition = Schema.Struct({
  sessionId: StudySessionId,
  position: SessionQuestionPosition,
})

export const makeSessionStatements = (sql: SqlClient.SqlClient) => {
  const selectLatestSession = (
    { userId, pathId }: typeof PathSessions.Encoded,
    conditions: ReadonlyArray<Statement.Fragment>,
  ) => sql`
    SELECT ${latestSession.columns}
    FROM ${sessions}
    LEFT JOIN ${documents} ON ${documents.id} = ${sessions.documentId}
    WHERE ${sql.and([
      sql`${sessions.userId} = ${userId}`,
      sql`${sessions.qualificationPathId} = ${pathId}`,
      ...conditions,
    ])}
    ORDER BY ${sessions.lastActivityAt} DESC, ${sessions.id} DESC
    LIMIT 1
  `

  const selectUpdatedSession = (update: Statement.Fragment) => sql`
    WITH s AS (
      ${update}
      RETURNING ${returnedSession.columns}
    )
    SELECT s.*, ${sessionDocument.columns}, ${answeredCount} AS answered_count, ${skippedCount} AS skipped_count
    FROM s
    LEFT JOIN ${documents} ON ${documents.id} = s.document_id
  `

  return {
    paginateResults: cursorQuery(sql, {
      Request: PathSession,
      Result: sessionQuestionResult.Result,
      key: Schema.Struct({ position: SessionQuestionPosition }),
      order: [['position', sessionQuestions.position, 'asc']],
      rows: ({ userId, pathId, sessionId }, window) => sql`
        SELECT ${sessionQuestionResult.columns}
        FROM ${sessions}
        JOIN ${sessionQuestions} ON ${sessionQuestions.studySessionId} = ${sessions.id}
        JOIN ${revisions} ON ${revisions.id} = ${sessionQuestions.questionRevisionId}
        LEFT JOIN ${submissions} ON ${submissions.studySessionId} = ${sessionQuestions.studySessionId}
          AND ${submissions.position} = ${sessionQuestions.position}
        WHERE ${sessions.id} = ${sessionId}
          AND ${sessions.userId} = ${userId}
          AND ${sessions.qualificationPathId} = ${pathId}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findUnfinished: SqlSchema.findOneOption({
      Request: Schema.Struct({
        ...PathSessions.fields,
        kind: StudySessionKind,
        documentId: Schema.Option(ReferenceDocumentId),
      }),
      Result: StudySession,
      execute: ({ kind, documentId, ...path }) =>
        selectLatestSession(path, [
          sql`${sessions.kind} = ${kind}`,
          Option.match(documentId, {
            onNone: () => sql`${sessions.documentId} IS NULL`,
            onSome: id => sql`${sessions.documentId} = ${id}`,
          }),
          sql`${sessions.endedAt} IS NULL`,
        ]),
    }),
    findLatest: SqlSchema.findOneOption({
      Request: Schema.Struct({
        ...PathSessions.fields,
        kind: StudySessionKind,
        documentId: Schema.Option(ReferenceDocumentId),
      }),
      Result: StudySession,
      execute: ({ kind, documentId, ...path }) =>
        selectLatestSession(path, [
          sql`${sessions.kind} = ${kind}`,
          ...Option.match(documentId, {
            onNone: () => [],
            onSome: id => [sql`${sessions.documentId} = ${id}`],
          }),
        ]),
    }),
    findLatestUnfinished: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...PathSessions.fields, kind: StudySessionKind }),
      Result: StudySession,
      execute: ({ kind, ...path }) =>
        selectLatestSession(path, [
          sql`${sessions.kind} = ${kind}`,
          sql`${sessions.endedAt} IS NULL`,
        ]),
    }),
    findSession: SqlSchema.findOneOption({
      Request: PathSession,
      Result: StudySession,
      execute: ({ sessionId, ...path }) =>
        selectLatestSession(path, [sql`${sessions.id} = ${sessionId}`]),
    }),
    findQuestion: SqlSchema.findAll({
      Request: Schema.Struct({ ...PathSession.fields, position: SessionQuestionPosition }),
      Result: SessionQuestionRow,
      execute: ({ userId, pathId, sessionId, position }) => sql`
        SELECT ${presentedQuestion.columns},
          EXISTS (
            SELECT 1
            FROM ${favorites}
            WHERE ${favorites.userId} = ${userId}
              AND ${favorites.questionId} = ${sessionQuestions.questionId}
          ) AS is_favorite,
          ${presentedNote.columns}
        FROM ${sessions}
        JOIN ${sessionQuestions} ON ${sessionQuestions.studySessionId} = ${sessions.id}
        JOIN ${revisions} ON ${revisions.id} = ${sessionQuestions.questionRevisionId}
        JOIN ${questions} ON ${questions.id} = ${sessionQuestions.questionId}
        LEFT JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
        LEFT JOIN ${notes} ON ${notes.userId} = ${userId}
          AND ${notes.questionId} = ${sessionQuestions.questionId}
        LEFT JOIN ${noteRevisions} ON ${noteRevisions.id} = ${notes.questionRevisionId}
        JOIN ${options} ON ${options.studySessionId} = ${sessionQuestions.studySessionId}
          AND ${options.position} = ${sessionQuestions.position}
        JOIN ${answers} ON ${answers.id} = ${options.questionAnswerId}
        LEFT JOIN ${submissions} ON ${submissions.studySessionId} = ${sessionQuestions.studySessionId}
          AND ${submissions.position} = ${sessionQuestions.position}
        WHERE ${sessions.id} = ${sessionId}
          AND ${sessions.userId} = ${userId}
          AND ${sessions.qualificationPathId} = ${pathId}
          AND ${sessionQuestions.position} = ${position}
        ORDER BY ${options.optionPosition}
        LIMIT 3
      `,
    }),
    findNextOpenPosition: SqlSchema.findOneOption({
      Request: SessionPosition,
      Result: openPosition.Result,
      execute: ({ sessionId, position }) => sql`
        SELECT ${openPosition.columns}
        FROM ${sessionQuestions}
        JOIN ${revisions} ON ${revisions.id} = ${sessionQuestions.questionRevisionId}
        LEFT JOIN ${submissions} ON ${submissions.studySessionId} = ${sessionQuestions.studySessionId}
          AND ${submissions.position} = ${sessionQuestions.position}
        WHERE ${sessionQuestions.studySessionId} = ${sessionId}
          AND ${submissions.position} IS NULL
          AND ${revisions.withdrawnAt} IS NULL
        ORDER BY ${sessionQuestions.position} <= ${position}, ${sessionQuestions.position}
        LIMIT 1
      `,
    }),
    findResultCounts: SqlSchema.findOne({
      Request: StudySessionId,
      Result: resultCounts.Result,
      execute: sessionId => sql`
        SELECT ${resultCounts.columns}
        FROM ${writtenStudyAnswers}
        WHERE ${writtenStudyAnswers.studySessionId} = ${sessionId}
      `,
    }),
    createSession: SqlSchema.findOne({
      Request: writtenStudySessions.insertSchema(
        'userId',
        'qualificationPathId',
        'kind',
        'documentId',
        'userExamGoalVersion',
        'questionCount',
      ),
      Result: StudySession,
      execute: values => sql`
        WITH s AS (
          INSERT INTO ${writtenStudySessions} ${sql.insert(values)}
          RETURNING ${returnedSession.columns}
        )
        SELECT s.*, ${sessionDocument.columns}, 0 AS answered_count, 0 AS skipped_count
        FROM s
        LEFT JOIN ${documents} ON ${documents.id} = s.document_id
      `,
    }),
    addQuestions: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        writtenStudySessionQuestions.insertSchema(
          'studySessionId',
          'position',
          'questionId',
          'questionRevisionId',
        ),
      ),
      execute: rows => sql`INSERT INTO ${writtenStudySessionQuestions} ${sql.insert(rows)}`,
    }),
    addAnswerOptions: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        writtenStudySessionAnswerOptions.insertSchema(
          'studySessionId',
          'position',
          'questionRevisionId',
          'optionPosition',
          'questionAnswerId',
        ),
      ),
      execute: rows => sql`INSERT INTO ${writtenStudySessionAnswerOptions} ${sql.insert(rows)}`,
    }),
    moveSession: SqlSchema.findOne({
      Request: Schema.Struct({
        sessionId: StudySessionId,
        currentPosition: SessionQuestionPosition,
      }),
      Result: StudySession,
      execute: ({ sessionId, currentPosition }) =>
        selectUpdatedSession(sql`
          UPDATE ${writtenStudySessions}
          SET ${Table.names(writtenStudySessions.currentPosition)} = ${currentPosition},
            ${Table.names(writtenStudySessions.lastActivityAt)} = now()
          WHERE ${writtenStudySessions.id} = ${sessionId}
        `),
    }),
    endSession: SqlSchema.findOne({
      Request: StudySessionId,
      Result: StudySession,
      execute: sessionId =>
        selectUpdatedSession(sql`
          UPDATE ${writtenStudySessions}
          SET ${Table.names(writtenStudySessions.endedAt)} = now()
          WHERE ${writtenStudySessions.id} = ${sessionId}
            AND ${writtenStudySessions.endedAt} IS NULL
        `),
    }),
    openExplanation: SqlSchema.findOne({
      Request: SessionPosition,
      Result: openedExplanation.Result,
      execute: ({ sessionId, position }) => sql`
        UPDATE ${writtenStudySessionQuestions}
        SET ${Table.names(writtenStudySessionQuestions.explanationOpenedAt)} = now()
        WHERE ${writtenStudySessionQuestions.studySessionId} = ${sessionId}
          AND ${writtenStudySessionQuestions.position} = ${position}
          AND ${writtenStudySessionQuestions.explanationOpenedAt} IS NULL
        RETURNING ${openedExplanation.columns}
      `,
    }),
    openNote: SqlSchema.findOne({
      Request: SessionPosition,
      Result: openedNote.Result,
      execute: ({ sessionId, position }) => sql`
        UPDATE ${writtenStudySessionQuestions}
        SET ${Table.names(writtenStudySessionQuestions.noteOpenedAt)} = now()
        WHERE ${writtenStudySessionQuestions.studySessionId} = ${sessionId}
          AND ${writtenStudySessionQuestions.position} = ${position}
          AND ${writtenStudySessionQuestions.noteOpenedAt} IS NULL
        RETURNING ${openedNote.columns}
      `,
    }),
    addAnswer: SqlSchema.findOne({
      Request: writtenStudyAnswers.insertSchema(
        'studySessionId',
        'position',
        'questionRevisionId',
        'questionAnswerId',
        'isCorrect',
        'isAssisted',
      ),
      Result: submittedAnswer.Result,
      execute: values => sql`
        INSERT INTO ${writtenStudyAnswers} ${sql.insert(values)}
        RETURNING ${submittedAnswer.columns}
      `,
    }),
    deletePathSessions: SqlSchema.void({
      Request: PathSessions,
      execute: ({ userId, pathId }) => sql`
        DELETE FROM ${writtenStudySessions}
        WHERE ${writtenStudySessions.userId} = ${userId}
          AND ${writtenStudySessions.qualificationPathId} = ${pathId}
      `,
    }),
  }
}
