import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Schema } from 'effect'
import { SqlClient, SqlSchema, type Statement } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  chamberOfficeEmails,
  chamberOfficePhones,
  chamberOffices,
  chamberWebsites,
  checklistItems,
  examSessions,
  processStageDates,
  processStages,
} from '~backend/database/tables/qualifications.js'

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
  unpublish: (table: Statement.Fragment, id: string) =>
    sql`UPDATE ${table} SET published = false WHERE id = ${id}`,
})

export const qualificationFixtureStatements = SqlClient.SqlClient.useSync(
  makeQualificationFixtureStatements,
)
