import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  chamberOfficeEmails,
  chamberOfficePhones,
  chamberOffices,
  chamberWebsites,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const offices = chamberOffices.as('o')

const phones = chamberOfficePhones.as('c')

const emails = chamberOfficeEmails.as('c')

const websites = chamberWebsites.as('w')

const managedOffice = Table.select(
  offices.pick(
    'id',
    'name',
    'address',
    'isPrimary',
    'openingHours',
    'sortOrder',
    'published',
    'sourceUrl',
    'checkedAt',
  ),
)

const managedPhone = Table.select(phones.pick('officeId', 'value', 'label'))

const managedEmail = Table.select(emails.pick('officeId', 'value', 'label'))

const managedWebsite = Table.select(
  websites.pick('id', 'url', 'label', 'kind', 'sortOrder', 'published', 'sourceUrl', 'checkedAt'),
)

const Owner = Schema.Struct({
  chamberId: Schema.Union([GeneralChamberId, DistrictChamberId]),
  district: Schema.Boolean,
})

export const makeManagedContactStatements = (sql: SqlClient.SqlClient) => ({
  findOffices: SqlSchema.findAll({
    Request: Owner,
    Result: managedOffice.Result,
    execute: ({ chamberId, district }) => sql`
      SELECT ${managedOffice.columns}
      FROM ${offices}
      WHERE ${district ? offices.districtChamberId : offices.generalChamberId} = ${chamberId}
      ORDER BY ${offices.sortOrder}, ${offices.id}
    `,
  }),
  findPhones: SqlSchema.findAll({
    Request: Owner,
    Result: managedPhone.Result,
    execute: ({ chamberId, district }) => sql`
      SELECT ${managedPhone.columns}
      FROM ${phones}
      JOIN ${offices} ON ${offices.id} = ${phones.officeId}
      WHERE ${district ? offices.districtChamberId : offices.generalChamberId} = ${chamberId}
      ORDER BY ${phones.sortOrder}, ${phones.id}
    `,
  }),
  findEmails: SqlSchema.findAll({
    Request: Owner,
    Result: managedEmail.Result,
    execute: ({ chamberId, district }) => sql`
      SELECT ${managedEmail.columns}
      FROM ${emails}
      JOIN ${offices} ON ${offices.id} = ${emails.officeId}
      WHERE ${district ? offices.districtChamberId : offices.generalChamberId} = ${chamberId}
      ORDER BY ${emails.sortOrder}, ${emails.id}
    `,
  }),
  findWebsites: SqlSchema.findAll({
    Request: Owner,
    Result: managedWebsite.Result,
    execute: ({ chamberId, district }) => sql`
      SELECT ${managedWebsite.columns}
      FROM ${websites}
      WHERE ${district ? websites.districtChamberId : websites.generalChamberId} = ${chamberId}
      ORDER BY ${websites.sortOrder}, ${websites.id}
    `,
  }),
})
