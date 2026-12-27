import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import {
  ProcessStageCode,
  ProcessStageDateId,
  ProcessStageId,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  checklistItems,
  districtChambers,
  examSessions,
  generalChambers,
  processStageDates,
  processStages,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const found = Schema.Struct({})

const stageOwner = Table.select(processStages.pick('generalChamberId'))

const itemOwner = Table.select(checklistItems.pick('generalChamberId'))

const createdStage = Table.select(processStages.pick('id'))

const createdDate = Table.select(processStageDates.pick('id'))

const createdItem = Table.select(checklistItems.pick('id'))

const currentDate = Table.select(
  processStageDates.pick('id', 'startsAt', 'endsAt', 'isConfirmed', 'changedAt'),
)

const stageColumns = [
  'name',
  'phase',
  'description',
  'sortOrder',
  'published',
  'sourceUrl',
  'checkedAt',
] as const

const dateColumns = [
  'startsAt',
  'endsAt',
  'isConfirmed',
  'changedAt',
  'sourceUrl',
  'checkedAt',
] as const

const itemColumns = [
  'text',
  'stageId',
  'sortOrder',
  'carriesOver',
  'published',
  'sourceUrl',
  'checkedAt',
] as const

const Scope = Schema.Struct({
  stageId: ProcessStageId,
  examSessionId: ExamSessionId,
  districtChamberId: Schema.OptionFromNullOr(DistrictChamberId),
})

export const makeProcessWriteStatements = (sql: SqlClient.SqlClient) => ({
  lockChamber: SqlSchema.findOneOption({
    Request: GeneralChamberId,
    Result: found,
    execute: id => sql`
      SELECT 1 FROM ${generalChambers} WHERE ${generalChambers.id} = ${id} FOR NO KEY UPDATE
    `,
  }),
  lockStageChamber: SqlSchema.findOneOption({
    Request: ProcessStageId,
    Result: stageOwner.Result,
    execute: id => sql`
      SELECT ${stageOwner.columns}
      FROM ${processStages}
      INNER JOIN ${generalChambers} ON ${generalChambers.id} = ${processStages.generalChamberId}
      WHERE ${processStages.id} = ${id}
      FOR NO KEY UPDATE
    `,
  }),
  lockItemChamber: SqlSchema.findOneOption({
    Request: ChecklistItemId,
    Result: itemOwner.Result,
    execute: id => sql`
      SELECT ${itemOwner.columns}
      FROM ${checklistItems}
      INNER JOIN ${generalChambers} ON ${generalChambers.id} = ${checklistItems.generalChamberId}
      WHERE ${checklistItems.id} = ${id}
      FOR NO KEY UPDATE
    `,
  }),
  findStageCode: SqlSchema.findAll({
    Request: Schema.Struct({ generalChamberId: GeneralChamberId, code: ProcessStageCode }),
    Result: found,
    execute: ({ generalChamberId, code }) => sql`
      SELECT 1
      FROM ${processStages}
      WHERE ${processStages.generalChamberId} = ${generalChamberId}
        AND ${processStages.code} = ${code}
    `,
  }),
  findStageOrder: SqlSchema.findAll({
    Request: Schema.Struct({
      generalChamberId: GeneralChamberId,
      sortOrder: Schema.Int,
      exceptId: Schema.NullOr(ProcessStageId),
    }),
    Result: found,
    execute: ({ generalChamberId, sortOrder, exceptId }) => sql`
      SELECT 1
      FROM ${processStages}
      WHERE ${processStages.generalChamberId} = ${generalChamberId}
        AND ${processStages.sortOrder} = ${sortOrder}
        AND ${processStages.id} IS DISTINCT FROM ${exceptId}
      LIMIT 1
    `,
  }),
  findItemOrder: SqlSchema.findAll({
    Request: Schema.Struct({
      generalChamberId: GeneralChamberId,
      sortOrder: Schema.Int,
      exceptId: Schema.NullOr(ChecklistItemId),
    }),
    Result: found,
    execute: ({ generalChamberId, sortOrder, exceptId }) => sql`
      SELECT 1
      FROM ${checklistItems}
      WHERE ${checklistItems.generalChamberId} = ${generalChamberId}
        AND ${checklistItems.sortOrder} = ${sortOrder}
        AND ${checklistItems.id} IS DISTINCT FROM ${exceptId}
      LIMIT 1
    `,
  }),
  findChamberStage: SqlSchema.findAll({
    Request: Schema.Struct({ generalChamberId: GeneralChamberId, id: ProcessStageId }),
    Result: found,
    execute: ({ generalChamberId, id }) => sql`
      SELECT 1
      FROM ${processStages}
      WHERE ${processStages.id} = ${id}
        AND ${processStages.generalChamberId} = ${generalChamberId}
    `,
  }),
  findScope: SqlSchema.findAll({
    Request: Schema.Struct({
      generalChamberId: GeneralChamberId,
      examSessionId: ExamSessionId,
      districtChamberId: Schema.OptionFromNullOr(DistrictChamberId),
    }),
    Result: found,
    execute: ({ generalChamberId, examSessionId, districtChamberId }) => sql`
      SELECT 1
      FROM ${examSessions}
      WHERE ${examSessions.id} = ${examSessionId}
        AND ${examSessions.generalChamberId} = ${generalChamberId}
        AND (
          ${districtChamberId}::uuid IS NULL
          OR EXISTS (
            SELECT 1
            FROM ${districtChambers}
            WHERE ${districtChambers.id} = ${districtChamberId}
              AND ${districtChambers.generalChamberId} = ${generalChamberId}
          )
        )
    `,
  }),
  insertStage: SqlSchema.findOne({
    Request: processStages.insertSchema('generalChamberId', 'code', ...stageColumns),
    Result: createdStage.Result,
    execute: values => sql`
      INSERT INTO ${processStages} ${sql.insert(values)} RETURNING ${createdStage.columns}
    `,
  }),
  updateStage: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ProcessStageId,
      ...processStages.updateSchema(...stageColumns).fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${processStages}
      SET ${sql.update(values)}
      WHERE ${processStages.id} = ${id}
      RETURNING 1
    `,
  }),
  lockDate: SqlSchema.findOneOption({
    Request: Scope,
    Result: currentDate.Result,
    execute: ({ stageId, examSessionId, districtChamberId }) => sql`
      SELECT ${currentDate.columns}
      FROM ${processStageDates}
      WHERE ${processStageDates.stageId} = ${stageId}
        AND ${processStageDates.examSessionId} = ${examSessionId}
        AND ${processStageDates.districtChamberId} IS NOT DISTINCT FROM ${districtChamberId}
        AND ${processStageDates.removedAt} IS NULL
      FOR NO KEY UPDATE
    `,
  }),
  insertDate: SqlSchema.findOne({
    Request: processStageDates.insertSchema(
      'stageId',
      'examSessionId',
      'districtChamberId',
      ...dateColumns,
    ),
    Result: createdDate.Result,
    execute: values => sql`
      INSERT INTO ${processStageDates} ${sql.insert(values)} RETURNING ${createdDate.columns}
    `,
  }),
  updateDate: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ProcessStageDateId,
      ...processStageDates.updateSchema(...dateColumns).fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${processStageDates}
      SET ${sql.update(values)}
      WHERE ${processStageDates.id} = ${id}
      RETURNING 1
    `,
  }),
  removeDate: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ProcessStageDateId,
      ...processStageDates.updateSchema('removedAt').fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${processStageDates}
      SET ${sql.update(values)}
      WHERE ${processStageDates.id} = ${id}
        AND ${processStageDates.removedAt} IS NULL
      RETURNING 1
    `,
  }),
  insertItem: SqlSchema.findOne({
    Request: checklistItems.insertSchema('generalChamberId', ...itemColumns),
    Result: createdItem.Result,
    execute: values => sql`
      INSERT INTO ${checklistItems} ${sql.insert(values)} RETURNING ${createdItem.columns}
    `,
  }),
  updateItem: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ChecklistItemId,
      ...checklistItems.updateSchema(...itemColumns).fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${checklistItems}
      SET ${sql.update(values)}
      WHERE ${checklistItems.id} = ${id}
      RETURNING 1
    `,
  }),
  checkStage: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ProcessStageId,
      ...processStages.updateSchema('checkedAt').fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${processStages}
      SET ${sql.update(values)}
      WHERE ${processStages.id} = ${id}
      RETURNING 1
    `,
  }),
  checkDate: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ProcessStageDateId,
      ...processStageDates.updateSchema('checkedAt').fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${processStageDates}
      SET ${sql.update(values)}
      WHERE ${processStageDates.id} = ${id}
        AND ${processStageDates.removedAt} IS NULL
      RETURNING 1
    `,
  }),
  checkItem: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ChecklistItemId,
      ...checklistItems.updateSchema('checkedAt').fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${checklistItems}
      SET ${sql.update(values)}
      WHERE ${checklistItems.id} = ${id}
      RETURNING 1
    `,
  }),
})
