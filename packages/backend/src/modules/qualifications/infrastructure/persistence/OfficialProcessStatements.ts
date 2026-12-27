import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  checklistItems,
  processStageDates,
  processStages,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const stages = processStages.as('s')
const items = checklistItems.as('i')

const stageDates = processStageDates.as('d')

const publishedStage = Table.select(
  processStages.pick('id', 'code', 'name', 'phase', 'description', 'sourceUrl', 'checkedAt'),
)

const listedItem = Table.select(items.pick('id', 'text', 'stageId', 'carriesOver'))

const carryingOverItem = Table.select(items.pick('id'))

const publishedStageDate = Table.select(
  stageDates.pick(
    'stageId',
    'districtChamberId',
    'startsAt',
    'endsAt',
    'isConfirmed',
    'sourceUrl',
    'checkedAt',
    'changedAt',
  ),
)

const removedStageDate = Table.select(
  stageDates.pick('stageId', 'districtChamberId', 'startsAt', 'endsAt', 'isConfirmed', 'removedAt'),
)

export const makeOfficialProcessStatements = (sql: SqlClient.SqlClient) => ({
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
        AND ${stageDates.removedAt} IS NULL
        AND (
          ${stageDates.districtChamberId} IS NULL
          OR ${stageDates.districtChamberId} = ${districtChamberId}
        )
      ORDER BY ${stages.sortOrder}, ${stageDates.id}
    `,
  }),
  findRemovedDistrictDates: SqlSchema.findAll({
    Request: Schema.Struct({
      generalChamberId: GeneralChamberId,
      examSessionId: ExamSessionId,
      districtChamberId: Schema.OptionFromNullOr(DistrictChamberId),
    }),
    Result: removedStageDate.Result,
    execute: ({ generalChamberId, examSessionId, districtChamberId }) => sql`
      SELECT ${removedStageDate.columns}
      FROM ${stageDates}
      JOIN ${stages} ON ${stages.id} = ${stageDates.stageId}
      WHERE ${stages.generalChamberId} = ${generalChamberId}
        AND ${stages.published}
        AND ${stageDates.examSessionId} = ${examSessionId}
        AND ${stageDates.districtChamberId} = ${districtChamberId}
        AND ${stageDates.removedAt} IS NOT NULL
    `,
  }),
  findChecklistItems: SqlSchema.findAll({
    Request: GeneralChamberId,
    Result: listedItem.Result,
    execute: generalChamberId => sql`
      SELECT ${listedItem.columns}
      FROM ${items}
      WHERE ${items.generalChamberId} = ${generalChamberId}
        AND ${items.published}
      ORDER BY ${items.sortOrder}, ${items.id}
    `,
  }),
  findCarryingOverItems: SqlSchema.findAll({
    Request: GeneralChamberId,
    Result: carryingOverItem.Result,
    execute: generalChamberId => sql`
      SELECT ${carryingOverItem.columns}
      FROM ${items}
      WHERE ${items.generalChamberId} = ${generalChamberId}
        AND ${items.carriesOver}
    `,
  }),
})
