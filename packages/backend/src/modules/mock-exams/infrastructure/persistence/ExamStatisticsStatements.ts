import { type SqlClient, SqlSchema } from 'effect/sql'
import { mockExamScoreStatistics, mockExamStatistics } from '~backend/database/tables/mock-exams.js'
import * as Table from '~backend/runtime/database/Table.js'

const excludedStatistics = mockExamStatistics.as('excluded')

export const makeExamStatisticsStatements = (sql: SqlClient.SqlClient) => ({
  addFinishedExam: SqlSchema.void({
    Request: mockExamStatistics.insertSchema(
      'blueprintId',
      'blueprintVersion',
      'studyDay',
      'finishedCount',
      'passedCount',
      'activeSeconds',
    ),
    execute: values => sql`
      INSERT INTO ${mockExamStatistics} ${sql.insert(values)}
      ON CONFLICT (${Table.names(
        mockExamStatistics.blueprintId,
        mockExamStatistics.blueprintVersion,
        mockExamStatistics.studyDay,
      )}) DO UPDATE
      SET ${Table.names(mockExamStatistics.finishedCount)} = ${mockExamStatistics.finishedCount} + ${excludedStatistics.finishedCount},
        ${Table.names(mockExamStatistics.passedCount)} = ${mockExamStatistics.passedCount} + ${excludedStatistics.passedCount},
        ${Table.names(mockExamStatistics.activeSeconds)} = ${mockExamStatistics.activeSeconds} + ${excludedStatistics.activeSeconds}
    `,
  }),
  addScore: SqlSchema.void({
    Request: mockExamScoreStatistics.insertSchema(
      'blueprintId',
      'blueprintVersion',
      'studyDay',
      'percent',
      'attemptCount',
    ),
    execute: values => sql`
      INSERT INTO ${mockExamScoreStatistics} ${sql.insert(values)}
      ON CONFLICT (${Table.names(
        mockExamScoreStatistics.blueprintId,
        mockExamScoreStatistics.blueprintVersion,
        mockExamScoreStatistics.studyDay,
        mockExamScoreStatistics.percent,
      )}) DO UPDATE
      SET ${Table.names(mockExamScoreStatistics.attemptCount)} = ${mockExamScoreStatistics.attemptCount} + 1
    `,
  }),
})
