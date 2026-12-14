import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~api/database/table.js'
import {
  chamberOfficeEmails,
  chamberOfficePhones,
  chamberOffices,
  chamberWebsites,
  districtChambers,
  generalChambers,
} from '~api/database/tables/exam-calendar.js'
import { qualificationPaths, specializations } from '~api/database/tables/qualification-paths.js'

const insertedOffice = Table.select(chamberOffices.pick('id'))

const insertedWebsite = Table.select(chamberWebsites.pick('id'))

const offices = chamberOffices.as('o')

const phones = chamberOfficePhones.as('c')

const emails = chamberOfficeEmails.as('c')

const websites = chamberWebsites.as('w')

const general = generalChambers.as('g')

const specialized = specializations.as('s')

const paths = qualificationPaths.as('p')

const listedOffice = Table.select(
  offices.pick('id', 'name', 'address', 'isPrimary', 'openingHours', 'sourceUrl', 'checkedAt'),
)

const listedPhone = Table.select(phones.pick('officeId', 'value', 'label'))

const listedEmail = Table.select(emails.pick('officeId', 'value', 'label'))

const listedWebsite = Table.select(
  websites.pick('id', 'url', 'label', 'kind', 'sourceUrl', 'checkedAt'),
)

const generalChamber = Table.select(general.pick('id', 'name', 'shortName'))

const districtChamber = Table.select(districtChambers.pick('id', 'name', 'shortName'))

const ChamberOwner = Schema.Struct({
  chamberId: Schema.Union([GeneralChamberId, DistrictChamberId]),
  district: Schema.Boolean,
})

export const makeChamberContactStatements = (sql: SqlClient.SqlClient) => ({
  findGeneralChamberForPath: SqlSchema.findOne({
    Request: QualificationPathId,
    Result: generalChamber.Result,
    execute: pathId => sql`
      SELECT ${generalChamber.columns}
      FROM ${general}
      JOIN ${specialized} ON ${specialized.generalChamberId} = ${general.id}
      JOIN ${paths} ON ${paths.specializationId} = ${specialized.id}
      WHERE ${paths.id} = ${pathId}
      LIMIT 1
    `,
  }),
  findDistrictChamber: SqlSchema.findOne({
    Request: DistrictChamberId,
    Result: districtChamber.Result,
    execute: id => sql`
      SELECT ${districtChamber.columns}
      FROM ${districtChambers}
      WHERE ${districtChambers.id} = ${id}
      LIMIT 1
    `,
  }),
  findOffices: SqlSchema.findAll({
    Request: ChamberOwner,
    Result: listedOffice.Result,
    execute: ({ chamberId, district }) => sql`
      SELECT ${listedOffice.columns}
      FROM ${offices}
      WHERE ${district ? offices.districtChamberId : offices.generalChamberId} = ${chamberId}
        AND ${offices.published}
      ORDER BY ${offices.isPrimary} DESC, ${offices.sortOrder}, ${offices.id}
    `,
  }),
  findPhones: SqlSchema.findAll({
    Request: ChamberOwner,
    Result: listedPhone.Result,
    execute: ({ chamberId, district }) => sql`
      SELECT ${listedPhone.columns}
      FROM ${phones}
      JOIN ${offices} ON ${offices.id} = ${phones.officeId}
      WHERE ${district ? offices.districtChamberId : offices.generalChamberId} = ${chamberId}
        AND ${offices.published}
      ORDER BY ${phones.sortOrder}, ${phones.id}
    `,
  }),
  findEmails: SqlSchema.findAll({
    Request: ChamberOwner,
    Result: listedEmail.Result,
    execute: ({ chamberId, district }) => sql`
      SELECT ${listedEmail.columns}
      FROM ${emails}
      JOIN ${offices} ON ${offices.id} = ${emails.officeId}
      WHERE ${district ? offices.districtChamberId : offices.generalChamberId} = ${chamberId}
        AND ${offices.published}
      ORDER BY ${emails.sortOrder}, ${emails.id}
    `,
  }),
  findWebsites: SqlSchema.findAll({
    Request: ChamberOwner,
    Result: listedWebsite.Result,
    execute: ({ chamberId, district }) => sql`
      SELECT ${listedWebsite.columns}
      FROM ${websites}
      WHERE ${district ? websites.districtChamberId : websites.generalChamberId} = ${chamberId}
        AND ${websites.published}
      ORDER BY ${websites.sortOrder}, ${websites.id}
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
})
