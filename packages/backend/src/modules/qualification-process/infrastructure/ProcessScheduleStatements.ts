import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { processStageDates, processStages } from '~backend/database/tables/qualification-process.js'

const stages = processStages.as('s')

const stageDates = processStageDates.as('d')

const publishedStage = Table.select(
  processStages.pick('id', 'code', 'name', 'phase', 'description', 'sourceUrl', 'checkedAt'),
)

const publishedStageDate = Table.select(
  stageDates.pick(
    'stageId',
    'districtChamberId',
    'startsAt',
    'endsAt',
    'isConfirmed',
    'sourceUrl',
    'checkedAt',
  ),
)

const insertedStage = Table.select(processStages.pick('id'))

const insertedDate = Table.select(processStageDates.pick('id'))

export const makeProcessScheduleStatements = (sql: SqlClient.SqlClient) => ({
  findStages: SqlSchema.findAll({
    Request: GeneralChamberId,
    Result: publishedStage.Result,
    execute: generalChamberId => sql`
      SELECT ${publishedStage.columns}
      FROM ${processStages}
      WHERE ${processStages.generalChamberId} = ${generalChamberId}
        AND ${processStages.published}
      ORDER BY ${processStages.sortOrder}, ${processStages.id}
    `,
  }),
  findStageDates: SqlSchema.findAll({
    Request: Schema.Struct({
      generalChamberId: GeneralChamberId,
      examSessionId: ExamSessionId,
      districtChamberId: Schema.OptionFromNullOr(DistrictChamberId),
    }),
    Result: publishedStageDate.Result,
    execute: ({ generalChamberId, examSessionId, districtChamberId }) => sql`
      SELECT ${publishedStageDate.columns}
      FROM ${stageDates}
      JOIN ${stages} ON ${stages.id} = ${stageDates.stageId}
      WHERE ${stages.generalChamberId} = ${generalChamberId}
        AND ${stages.published}
        AND ${stageDates.examSessionId} = ${examSessionId}
        AND (
          ${stageDates.districtChamberId} IS NULL
          OR ${stageDates.districtChamberId} = ${districtChamberId}
        )
      ORDER BY ${stages.sortOrder}, ${stageDates.id}
    `,
  }),
  addStage: SqlSchema.findOne({
    Request: processStages.insertSchema(
      'generalChamberId',
      'code',
      'name',
      'description',
      'phase',
      'sortOrder',
      'published',
      'sourceUrl',
      'checkedAt',
    ),
    Result: insertedStage.Result,
    execute: values => sql`
      INSERT INTO ${processStages} ${sql.insert(values)}
      RETURNING ${insertedStage.columns}
    `,
  }),
  addStageDate: SqlSchema.findOne({
    Request: processStageDates.insertSchema(
      'stageId',
      'examSessionId',
      'districtChamberId',
      'startsAt',
      'endsAt',
      'isConfirmed',
      'sourceUrl',
      'checkedAt',
    ),
    Result: insertedDate.Result,
    execute: values => sql`
      INSERT INTO ${processStageDates} ${sql.insert(values)}
      RETURNING ${insertedDate.columns}
    `,
  }),
})
