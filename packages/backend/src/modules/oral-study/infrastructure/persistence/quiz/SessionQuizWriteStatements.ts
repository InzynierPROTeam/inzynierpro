import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralSessionQuizAnswerOptions,
  oralSessionQuizAnswers,
  oralSessionQuizChecks,
  oralSessionQuizOptions,
  oralSessionQuizzes,
} from '~backend/database/tables/oral-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const insertedQuiz = Table.select(oralSessionQuizzes.pick('id'))

export const makeSessionQuizWriteStatements = (sql: SqlClient.SqlClient) => ({
  addQuiz: SqlSchema.findOne({
    Request: oralSessionQuizzes.insertSchema('studySessionId'),
    Result: insertedQuiz.Result,
    execute: values => sql`
      INSERT INTO ${oralSessionQuizzes} ${sql.insert(values)}
      RETURNING ${insertedQuiz.columns}
    `,
  }),
  addChecks: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      oralSessionQuizChecks.insertSchema(
        'quizId',
        'position',
        'studySessionId',
        'sessionPosition',
        'oralRevisionId',
        'knowledgeCheckRevisionId',
      ),
    ),
    execute: rows => sql`INSERT INTO ${oralSessionQuizChecks} ${sql.insert(rows)}`,
  }),
  addOptions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      oralSessionQuizOptions.insertSchema(
        'quizId',
        'position',
        'knowledgeCheckRevisionId',
        'optionPosition',
        'optionId',
      ),
    ),
    execute: rows => sql`INSERT INTO ${oralSessionQuizOptions} ${sql.insert(rows)}`,
  }),
  addAnswer: SqlSchema.void({
    Request: oralSessionQuizAnswers.insertSchema('quizId', 'position', 'isCorrect', 'answeredAt'),
    execute: values => sql`INSERT INTO ${oralSessionQuizAnswers} ${sql.insert(values)}`,
  }),
  addAnswerOptions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      oralSessionQuizAnswerOptions.insertSchema('quizId', 'position', 'optionId'),
    ),
    execute: rows => sql`INSERT INTO ${oralSessionQuizAnswerOptions} ${sql.insert(rows)}`,
  }),
})
