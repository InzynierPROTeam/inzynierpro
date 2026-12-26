import { UserId } from '@inzpro/domain/modules/identity/user'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralStudySelfAssessments,
  oralStudySessionQuestions,
  oralStudySessions,
} from '~backend/database/tables/oral-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const createdSession = Table.select(oralStudySessions.pick('id'))

const PathSessions = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeSessionWriteStatements = (sql: SqlClient.SqlClient) => ({
  createSession: SqlSchema.findOne({
    Request: oralStudySessions.insertSchema(
      'userId',
      'qualificationPathId',
      'kind',
      'categoryId',
      'userExamGoalVersion',
      'questionCount',
    ),
    Result: createdSession.Result,
    execute: values => sql`
        INSERT INTO ${oralStudySessions} ${sql.insert(values)}
        RETURNING ${createdSession.columns}
      `,
  }),
  addQuestions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      oralStudySessionQuestions.insertSchema(
        'studySessionId',
        'position',
        'questionId',
        'oralRevisionId',
      ),
    ),
    execute: rows => sql`INSERT INTO ${oralStudySessionQuestions} ${sql.insert(rows)}`,
  }),
  addSelfAssessment: SqlSchema.void({
    Request: oralStudySelfAssessments.insertSchema(
      'studySessionId',
      'position',
      'oralRevisionId',
      'selfAssessment',
    ),
    execute: values => sql`INSERT INTO ${oralStudySelfAssessments} ${sql.insert(values)}`,
  }),
  moveSession: SqlSchema.void({
    Request: Schema.Struct({
      sessionId: OralStudySessionId,
      currentPosition: SessionQuestionPosition,
    }),
    execute: ({ sessionId, currentPosition }) => sql`
        UPDATE ${oralStudySessions}
        SET ${Table.names(oralStudySessions.currentPosition)} = ${currentPosition},
          ${Table.names(oralStudySessions.lastActivityAt)} = now()
        WHERE ${oralStudySessions.id} = ${sessionId}
      `,
  }),
  endSession: SqlSchema.void({
    Request: OralStudySessionId,
    execute: sessionId => sql`
        UPDATE ${oralStudySessions}
        SET ${Table.names(oralStudySessions.endedAt)} = now()
        WHERE ${oralStudySessions.id} = ${sessionId}
          AND ${oralStudySessions.endedAt} IS NULL
      `,
  }),
  deletePathSessions: SqlSchema.void({
    Request: PathSessions,
    execute: ({ userId, pathId }) => sql`
        DELETE FROM ${oralStudySessions}
        WHERE ${oralStudySessions.userId} = ${userId}
          AND ${oralStudySessions.qualificationPathId} = ${pathId}
      `,
  }),
})
