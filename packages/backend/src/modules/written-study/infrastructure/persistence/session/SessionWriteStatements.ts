import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  writtenStudyAnswers,
  writtenStudySessionAnswerOptions,
  writtenStudySessionQuestions,
  writtenStudySessions,
} from '~backend/database/tables/written-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const createdSession = Table.select(writtenStudySessions.pick('id'))

const PathSessions = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const SessionPosition = Schema.Struct({
  sessionId: StudySessionId,
  position: SessionQuestionPosition,
})

export const makeSessionWriteStatements = (sql: SqlClient.SqlClient) => ({
  createSession: SqlSchema.findOne({
    Request: writtenStudySessions.insertSchema(
      'userId',
      'qualificationPathId',
      'kind',
      'documentId',
      'userExamGoalVersion',
      'questionCount',
    ),
    Result: createdSession.Result,
    execute: values => sql`
      INSERT INTO ${writtenStudySessions} ${sql.insert(values)}
      RETURNING ${createdSession.columns}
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
  addAnswer: SqlSchema.void({
    Request: writtenStudyAnswers.insertSchema(
      'studySessionId',
      'position',
      'questionRevisionId',
      'questionAnswerId',
      'isCorrect',
      'isAssisted',
    ),
    execute: values => sql`INSERT INTO ${writtenStudyAnswers} ${sql.insert(values)}`,
  }),
  moveSession: SqlSchema.void({
    Request: Schema.Struct({
      sessionId: StudySessionId,
      currentPosition: SessionQuestionPosition,
    }),
    execute: ({ sessionId, currentPosition }) => sql`
      UPDATE ${writtenStudySessions}
      SET ${Table.names(writtenStudySessions.currentPosition)} = ${currentPosition},
        ${Table.names(writtenStudySessions.lastActivityAt)} = now()
      WHERE ${writtenStudySessions.id} = ${sessionId}
    `,
  }),
  endSession: SqlSchema.void({
    Request: StudySessionId,
    execute: sessionId => sql`
      UPDATE ${writtenStudySessions}
      SET ${Table.names(writtenStudySessions.endedAt)} = now()
      WHERE ${writtenStudySessions.id} = ${sessionId}
        AND ${writtenStudySessions.endedAt} IS NULL
    `,
  }),
  openExplanation: SqlSchema.void({
    Request: SessionPosition,
    execute: ({ sessionId, position }) => sql`
      UPDATE ${writtenStudySessionQuestions}
      SET ${Table.names(writtenStudySessionQuestions.explanationOpenedAt)} = now()
      WHERE ${writtenStudySessionQuestions.studySessionId} = ${sessionId}
        AND ${writtenStudySessionQuestions.position} = ${position}
        AND ${writtenStudySessionQuestions.explanationOpenedAt} IS NULL
    `,
  }),
  openNote: SqlSchema.void({
    Request: SessionPosition,
    execute: ({ sessionId, position }) => sql`
      UPDATE ${writtenStudySessionQuestions}
      SET ${Table.names(writtenStudySessionQuestions.noteOpenedAt)} = now()
      WHERE ${writtenStudySessionQuestions.studySessionId} = ${sessionId}
        AND ${writtenStudySessionQuestions.position} = ${position}
        AND ${writtenStudySessionQuestions.noteOpenedAt} IS NULL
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
})
