import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  checklistItems,
  processStageDates,
  processStages,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const stages = processStages.as('s')

const dates = processStageDates.as('d')

const items = checklistItems.as('i')

const managedStage = Table.select(
  stages.pick(
    'id',
    'code',
    'name',
    'phase',
    'description',
    'sortOrder',
    'published',
    'sourceUrl',
    'checkedAt',
  ),
)

const managedDate = Table.select(
  dates.pick(
    'id',
    'stageId',
    'examSessionId',
    'districtChamberId',
    'startsAt',
    'endsAt',
    'isConfirmed',
    'sourceUrl',
    'checkedAt',
  ),
)

const managedItem = Table.select(
  items.pick(
    'id',
    'text',
    'stageId',
    'sortOrder',
    'carriesOver',
    'published',
    'sourceUrl',
    'checkedAt',
  ),
)

export const makeManagedProcessStatements = (sql: SqlClient.SqlClient) => ({
  findStages: SqlSchema.findAll({
    Request: GeneralChamberId,
    Result: managedStage.Result,
    execute: id => sql`
      SELECT ${managedStage.columns}
      FROM ${stages}
      WHERE ${stages.generalChamberId} = ${id}
      ORDER BY ${stages.sortOrder}, ${stages.id}
    `,
  }),
  findDates: SqlSchema.findAll({
    Request: GeneralChamberId,
    Result: managedDate.Result,
    execute: id => sql`
      SELECT ${managedDate.columns}
      FROM ${dates}
      JOIN ${stages} ON ${stages.id} = ${dates.stageId}
      WHERE ${stages.generalChamberId} = ${id}
        AND ${dates.removedAt} IS NULL
      ORDER BY ${dates.startsAt}, ${dates.id}
    `,
  }),
  findItems: SqlSchema.findAll({
    Request: GeneralChamberId,
    Result: managedItem.Result,
    execute: id => sql`
      SELECT ${managedItem.columns}
      FROM ${items}
      WHERE ${items.generalChamberId} = ${id}
      ORDER BY ${items.sortOrder}, ${items.id}
    `,
  }),
})
