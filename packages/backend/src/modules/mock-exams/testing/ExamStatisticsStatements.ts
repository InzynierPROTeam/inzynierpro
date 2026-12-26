import {
  ExamBlueprintId,
  ExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { mockExamScoreStatistics, mockExamStatistics } from '~backend/database/tables/mock-exams.js'
import * as Table from '~backend/runtime/database/Table.js'

const dailyStatistic = Table.select(
  mockExamStatistics.pick('studyDay', 'finishedCount', 'passedCount', 'activeSeconds'),
)

const scoreStatistic = Table.select(
  mockExamScoreStatistics.pick('studyDay', 'percent', 'attemptCount'),
)

const BlueprintVersion = Schema.Struct({
  blueprintId: ExamBlueprintId,
  version: ExamBlueprintVersion,
})

const makeStatements = (sql: SqlClient.SqlClient) => ({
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
})

const statements = Effect.map(SqlClient.SqlClient, makeStatements)

export const dailyStatistics = (blueprint: typeof BlueprintVersion.Type) =>
  Effect.flatMap(statements, ({ findDailyStatistics }) => findDailyStatistics(blueprint))

export const scoreStatistics = (blueprint: typeof BlueprintVersion.Type) =>
  Effect.flatMap(statements, ({ findScoreStatistics }) => findScoreStatistics(blueprint))
