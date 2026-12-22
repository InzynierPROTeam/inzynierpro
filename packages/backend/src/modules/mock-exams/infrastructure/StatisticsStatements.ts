import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Percent } from '@inzpro/domain/common/percent'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  ExamActiveSeconds,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  mockExamAttempts,
  mockExamScoreStatistics,
  mockExamStatistics,
} from '~backend/database/tables/mock-exams.js'

const dailyStatistic = Table.select(
  mockExamStatistics.pick('studyDay', 'finishedCount', 'passedCount', 'activeSeconds'),
)

const scoreStatistic = Table.select(
  mockExamScoreStatistics.pick('studyDay', 'percent', 'attemptCount'),
)

const recorded = Table.select({})

const excludedStatistics = mockExamStatistics.as('excluded')

const BlueprintVersion = Schema.Struct({
  blueprintId: ExamBlueprintId,
  version: ExamBlueprintVersion,
})

export const makeStatisticsStatements = (sql: SqlClient.SqlClient) => ({
  findDailyStatistics: SqlSchema.findAll({
    Request: BlueprintVersion,
    Result: dailyStatistic.Result,
    execute: ({ blueprintId, version }) => sql`
      SELECT ${dailyStatistic.columns}
      FROM ${mockExamStatistics}
      WHERE ${mockExamStatistics.blueprintId} = ${blueprintId}
        AND ${mockExamStatistics.blueprintVersion} = ${version}
      ORDER BY ${mockExamStatistics.studyDay}
    `,
  }),
  findScoreStatistics: SqlSchema.findAll({
    Request: BlueprintVersion,
    Result: scoreStatistic.Result,
    execute: ({ blueprintId, version }) => sql`
      SELECT ${scoreStatistic.columns}
      FROM ${mockExamScoreStatistics}
      WHERE ${mockExamScoreStatistics.blueprintId} = ${blueprintId}
        AND ${mockExamScoreStatistics.blueprintVersion} = ${version}
      ORDER BY ${mockExamScoreStatistics.studyDay}, ${mockExamScoreStatistics.percent}
    `,
  }),
  addFinishedAttempt: SqlSchema.findOne({
    Request: Schema.Struct({
      attemptId: MockExamAttemptId,
      studyDay: DateTimeUtc,
      passedCount: Schema.Int,
      activeSeconds: ExamActiveSeconds,
    }),
    Result: recorded.Result,
    execute: ({ attemptId, studyDay, passedCount, activeSeconds }) => sql`
      INSERT INTO ${mockExamStatistics} (${Table.names(
        mockExamStatistics.blueprintId,
        mockExamStatistics.blueprintVersion,
        mockExamStatistics.studyDay,
        mockExamStatistics.finishedCount,
        mockExamStatistics.passedCount,
        mockExamStatistics.activeSeconds,
      )})
      SELECT ${mockExamAttempts.blueprintId}, ${mockExamAttempts.blueprintVersion}, ${studyDay}, 1, ${passedCount}, ${activeSeconds}
      FROM ${mockExamAttempts}
      WHERE ${mockExamAttempts.id} = ${attemptId}
      ON CONFLICT (${Table.names(
        mockExamStatistics.blueprintId,
        mockExamStatistics.blueprintVersion,
        mockExamStatistics.studyDay,
      )}) DO UPDATE
      SET ${Table.names(mockExamStatistics.finishedCount)} = ${mockExamStatistics.finishedCount} + 1,
        ${Table.names(mockExamStatistics.passedCount)} = ${mockExamStatistics.passedCount} + ${excludedStatistics.passedCount},
        ${Table.names(mockExamStatistics.activeSeconds)} = ${mockExamStatistics.activeSeconds} + ${excludedStatistics.activeSeconds}
      RETURNING 1
    `,
  }),
  addScore: SqlSchema.findOne({
    Request: Schema.Struct({
      attemptId: MockExamAttemptId,
      studyDay: DateTimeUtc,
      percent: Percent,
    }),
    Result: recorded.Result,
    execute: ({ attemptId, studyDay, percent }) => sql`
      INSERT INTO ${mockExamScoreStatistics} (${Table.names(
        mockExamScoreStatistics.blueprintId,
        mockExamScoreStatistics.blueprintVersion,
        mockExamScoreStatistics.studyDay,
        mockExamScoreStatistics.percent,
        mockExamScoreStatistics.attemptCount,
      )})
      SELECT ${mockExamAttempts.blueprintId}, ${mockExamAttempts.blueprintVersion}, ${studyDay}, ${percent}, 1
      FROM ${mockExamAttempts}
      WHERE ${mockExamAttempts.id} = ${attemptId}
      ON CONFLICT (${Table.names(
        mockExamScoreStatistics.blueprintId,
        mockExamScoreStatistics.blueprintVersion,
        mockExamScoreStatistics.studyDay,
        mockExamScoreStatistics.percent,
      )}) DO UPDATE
      SET ${Table.names(mockExamScoreStatistics.attemptCount)} = ${mockExamScoreStatistics.attemptCount} + 1
      RETURNING 1
    `,
  }),
})
