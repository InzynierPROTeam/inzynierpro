import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import {
  chamberOfficeEmails,
  chamberOfficePhones,
  chamberOffices,
  chamberWebsites,
  checklistItems,
  districtChambers,
  examSessions,
  processStageDates,
  processStages,
  qualificationPaths,
  specializations,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const insertedOffice = Table.select(chamberOffices.pick('id'))
const insertedWebsite = Table.select(chamberWebsites.pick('id'))
const insertedSession = Table.select(examSessions.pick('id'))
const insertedStage = Table.select(processStages.pick('id'))
const insertedDate = Table.select(processStageDates.pick('id'))
const insertedItem = Table.select(checklistItems.pick('id'))

export const makeQualificationFixtureStatements = (sql: SqlClient.SqlClient) => ({
  addExamSession: SqlSchema.findOne({
    Request: examSessions.insertSchema(
      'generalChamberId',
      'name',
      'writtenAt',
      'isConfirmed',
      'oralPlanningAt',
      'selectionClosesAt',
      'published',
      'sourceUrl',
      'checkedAt',
    ),
    Result: insertedSession.Result,
    execute: values => sql`
      INSERT INTO ${examSessions} ${sql.insert(values)}
      RETURNING ${insertedSession.columns}
    `,
  }),
  closeSelection: SqlSchema.void({
    Request: Schema.Struct({ id: ExamSessionId, selectionClosesAt: DateTimeUtc }),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${examSessions}
      SET ${sql.update(changes)}
      WHERE ${examSessions.id} = ${id}
    `,
  }),
  addOffice: SqlSchema.findOne({
    Request: chamberOffices.insertSchema(
      'generalChamberId',
      'districtChamberId',
      'name',
      'address',
      'isPrimary',
      'openingHours',
      'sortOrder',
      'published',
      'sourceUrl',
      'checkedAt',
    ),
    Result: insertedOffice.Result,
    execute: values => sql`
      INSERT INTO ${chamberOffices} ${sql.insert(values)}
      RETURNING ${insertedOffice.columns}
    `,
  }),
  addPhones: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      chamberOfficePhones.insertSchema('officeId', 'value', 'label', 'sortOrder'),
    ),
    execute: rows => sql`INSERT INTO ${chamberOfficePhones} ${sql.insert(rows)}`,
  }),
  addEmails: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      chamberOfficeEmails.insertSchema('officeId', 'value', 'label', 'sortOrder'),
    ),
    execute: rows => sql`INSERT INTO ${chamberOfficeEmails} ${sql.insert(rows)}`,
  }),
  addWebsite: SqlSchema.findOne({
    Request: chamberWebsites.insertSchema(
      'generalChamberId',
      'districtChamberId',
      'url',
      'label',
      'kind',
      'sortOrder',
      'published',
      'sourceUrl',
      'checkedAt',
    ),
    Result: insertedWebsite.Result,
    execute: values => sql`
      INSERT INTO ${chamberWebsites} ${sql.insert(values)}
      RETURNING ${insertedWebsite.columns}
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
  addChecklistItem: SqlSchema.findOne({
    Request: checklistItems.insertSchema(
      'generalChamberId',
      'stageId',
      'text',
      'sortOrder',
      'carriesOver',
      'published',
      'sourceUrl',
      'checkedAt',
    ),
    Result: insertedItem.Result,
    execute: values => sql`
      INSERT INTO ${checklistItems} ${sql.insert(values)}
      RETURNING ${insertedItem.columns}
    `,
  }),
  setChecklistItemPublished: SqlSchema.void({
    Request: Schema.Struct({ id: ChecklistItemId, published: Schema.Boolean }),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${checklistItems}
      SET ${sql.update(changes)}
      WHERE ${checklistItems.id} = ${id}
    `,
  }),
  moveDistrictChamber: SqlSchema.void({
    Request: Schema.Struct({ id: DistrictChamberId, to: GeneralChamberId }),
    execute: ({ id, to }) => sql`
      UPDATE ${districtChambers}
      SET ${sql.update({ generalChamberId: to })}
      WHERE ${districtChambers.id} = ${id}
    `,
  }),
  moveExamSession: SqlSchema.void({
    Request: Schema.Struct({ id: ExamSessionId, to: GeneralChamberId }),
    execute: ({ id, to }) => sql`
      UPDATE ${examSessions}
      SET ${sql.update({ generalChamberId: to })}
      WHERE ${examSessions.id} = ${id}
    `,
  }),
  moveSpecialization: SqlSchema.void({
    Request: Schema.Struct({ id: SpecializationId, to: GeneralChamberId }),
    execute: ({ id, to }) => sql`
      UPDATE ${specializations}
      SET ${sql.update({ generalChamberId: to })}
      WHERE ${specializations.id} = ${id}
    `,
  }),
  movePath: SqlSchema.void({
    Request: Schema.Struct({ id: QualificationPathId, to: SpecializationId }),
    execute: ({ id, to }) => sql`
      UPDATE ${qualificationPaths}
      SET ${sql.update({ specializationId: to })}
      WHERE ${qualificationPaths.id} = ${id}
    `,
  }),
  touchSpecializationOf: SqlSchema.void({
    Request: QualificationPathId,
    execute: id => sql`
      UPDATE ${specializations}
      SET name = ${specializations.name}
      WHERE ${specializations.id} = (
        SELECT ${qualificationPaths.specializationId}
        FROM ${qualificationPaths}
        WHERE ${qualificationPaths.id} = ${id}
      )
    `,
  }),
  unpublishPath: SqlSchema.void({
    Request: QualificationPathId,
    execute: id => sql`
      UPDATE ${qualificationPaths}
      SET ${sql.update({ published: false })}
      WHERE ${qualificationPaths.id} = ${id}
    `,
  }),
  unpublishPathsOf: SqlSchema.void({
    Request: SpecializationId,
    execute: id => sql`
      UPDATE ${qualificationPaths}
      SET ${sql.update({ published: false })}
      WHERE ${qualificationPaths.specializationId} = ${id}
    `,
  }),
  unpublishSession: SqlSchema.void({
    Request: ExamSessionId,
    execute: id => sql`
      UPDATE ${examSessions}
      SET ${sql.update({ published: false })}
      WHERE ${examSessions.id} = ${id}
    `,
  }),
  unpublishDistrictChamber: SqlSchema.void({
    Request: DistrictChamberId,
    execute: id => sql`
      UPDATE ${districtChambers}
      SET ${sql.update({ published: false })}
      WHERE ${districtChambers.id} = ${id}
    `,
  }),
})

export const qualificationFixtureStatements = SqlClient.SqlClient.useSync(
  makeQualificationFixtureStatements,
)
