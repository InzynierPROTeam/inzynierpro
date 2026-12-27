import {
  ChamberOfficeId,
  ChamberWebsiteId,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  chamberOfficeEmails,
  chamberOfficePhones,
  chamberOffices,
  chamberWebsites,
  districtChambers,
  generalChambers,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const found = Schema.Struct({})

const createdOffice = Table.select(chamberOffices.pick('id'))

const createdWebsite = Table.select(chamberWebsites.pick('id'))

const officeColumns = [
  'name',
  'address',
  'isPrimary',
  'openingHours',
  'sortOrder',
  'published',
  'sourceUrl',
  'checkedAt',
] as const

const websiteColumns = [
  'url',
  'label',
  'kind',
  'sortOrder',
  'published',
  'sourceUrl',
  'checkedAt',
] as const

const officeContacts = Schema.NonEmptyArray(
  chamberOfficePhones.insertSchema('officeId', 'value', 'label', 'sortOrder'),
)

export const makeChamberContactWriteStatements = (sql: SqlClient.SqlClient) => ({
  lockGeneralOwner: SqlSchema.findOneOption({
    Request: GeneralChamberId,
    Result: found,
    execute: id => sql`
      SELECT 1 FROM ${generalChambers} WHERE ${generalChambers.id} = ${id} FOR NO KEY UPDATE
    `,
  }),
  lockDistrictOwner: SqlSchema.findOneOption({
    Request: DistrictChamberId,
    Result: found,
    execute: id => sql`
      SELECT 1 FROM ${districtChambers} WHERE ${districtChambers.id} = ${id} FOR NO KEY UPDATE
    `,
  }),
  insertOffice: SqlSchema.findOne({
    Request: chamberOffices.insertSchema('generalChamberId', 'districtChamberId', ...officeColumns),
    Result: createdOffice.Result,
    execute: values => sql`
      INSERT INTO ${chamberOffices} ${sql.insert(values)} RETURNING ${createdOffice.columns}
    `,
  }),
  updateOffice: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ChamberOfficeId,
      ...chamberOffices.updateSchema(...officeColumns).fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${chamberOffices}
      SET ${sql.update(values)}
      WHERE ${chamberOffices.id} = ${id}
      RETURNING 1
    `,
  }),
  insertPhones: SqlSchema.void({
    Request: officeContacts,
    execute: values => sql`INSERT INTO ${chamberOfficePhones} ${sql.insert(values)}`,
  }),
  insertEmails: SqlSchema.void({
    Request: officeContacts,
    execute: values => sql`INSERT INTO ${chamberOfficeEmails} ${sql.insert(values)}`,
  }),
  deletePhones: SqlSchema.void({
    Request: ChamberOfficeId,
    execute: officeId => sql`
      DELETE FROM ${chamberOfficePhones} WHERE ${chamberOfficePhones.officeId} = ${officeId}
    `,
  }),
  deleteEmails: SqlSchema.void({
    Request: ChamberOfficeId,
    execute: officeId => sql`
      DELETE FROM ${chamberOfficeEmails} WHERE ${chamberOfficeEmails.officeId} = ${officeId}
    `,
  }),
  insertWebsite: SqlSchema.findOne({
    Request: chamberWebsites.insertSchema(
      'generalChamberId',
      'districtChamberId',
      ...websiteColumns,
    ),
    Result: createdWebsite.Result,
    execute: values => sql`
      INSERT INTO ${chamberWebsites} ${sql.insert(values)} RETURNING ${createdWebsite.columns}
    `,
  }),
  updateWebsite: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ChamberWebsiteId,
      ...chamberWebsites.updateSchema(...websiteColumns).fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${chamberWebsites}
      SET ${sql.update(values)}
      WHERE ${chamberWebsites.id} = ${id}
      RETURNING 1
    `,
  }),
  deleteOffice: SqlSchema.findAll({
    Request: ChamberOfficeId,
    Result: found,
    execute: id => sql`
      DELETE FROM ${chamberOffices} WHERE ${chamberOffices.id} = ${id} RETURNING 1
    `,
  }),
  deleteWebsite: SqlSchema.findAll({
    Request: ChamberWebsiteId,
    Result: found,
    execute: id => sql`
      DELETE FROM ${chamberWebsites} WHERE ${chamberWebsites.id} = ${id} RETURNING 1
    `,
  }),
  checkOffice: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ChamberOfficeId,
      ...chamberOffices.updateSchema('checkedAt').fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${chamberOffices}
      SET ${sql.update(values)}
      WHERE ${chamberOffices.id} = ${id}
      RETURNING 1
    `,
  }),
  checkWebsite: SqlSchema.findAll({
    Request: Schema.Struct({
      id: ChamberWebsiteId,
      ...chamberWebsites.updateSchema('checkedAt').fields,
    }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${chamberWebsites}
      SET ${sql.update(values)}
      WHERE ${chamberWebsites.id} = ${id}
      RETURNING 1
    `,
  }),
  checkGeneralOffices: SqlSchema.void({
    Request: Schema.Struct({
      id: GeneralChamberId,
      ...chamberOffices.updateSchema('checkedAt').fields,
    }),
    execute: ({ id, ...values }) => sql`
      UPDATE ${chamberOffices}
      SET ${sql.update(values)}
      WHERE ${chamberOffices.generalChamberId} = ${id}
    `,
  }),
  checkDistrictOffices: SqlSchema.void({
    Request: Schema.Struct({
      id: DistrictChamberId,
      ...chamberOffices.updateSchema('checkedAt').fields,
    }),
    execute: ({ id, ...values }) => sql`
      UPDATE ${chamberOffices}
      SET ${sql.update(values)}
      WHERE ${chamberOffices.districtChamberId} = ${id}
    `,
  }),
  checkGeneralWebsites: SqlSchema.void({
    Request: Schema.Struct({
      id: GeneralChamberId,
      ...chamberWebsites.updateSchema('checkedAt').fields,
    }),
    execute: ({ id, ...values }) => sql`
      UPDATE ${chamberWebsites}
      SET ${sql.update(values)}
      WHERE ${chamberWebsites.generalChamberId} = ${id}
    `,
  }),
  checkDistrictWebsites: SqlSchema.void({
    Request: Schema.Struct({
      id: DistrictChamberId,
      ...chamberWebsites.updateSchema('checkedAt').fields,
    }),
    execute: ({ id, ...values }) => sql`
      UPDATE ${chamberWebsites}
      SET ${sql.update(values)}
      WHERE ${chamberWebsites.districtChamberId} = ${id}
    `,
  }),
})
