import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  districtChambers,
  examSessions,
  generalChambers,
  processStageDates,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const found = Schema.Struct({})

const generalChamber = Table.select(generalChambers.pick('id'))

const districtOwner = Table.select(districtChambers.pick('generalChamberId'))

const createdSession = Table.select(examSessions.pick('id'))

const createdDistrictChamber = Table.select(districtChambers.pick('id'))

const sessionFields = examSessions.updateSchema(
  'name',
  'writtenAt',
  'isConfirmed',
  'oralPlanningAt',
  'selectionClosesAt',
  'published',
  'sourceUrl',
  'checkedAt',
).fields

export const lockedSession = Table.select(
  examSessions.pick(
    'id',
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
)

const newSession = examSessions.insertSchema(
  'generalChamberId',
  'name',
  'writtenAt',
  'isConfirmed',
  'oralPlanningAt',
  'selectionClosesAt',
  'published',
  'sourceUrl',
  'checkedAt',
)

const districtFields = districtChambers.updateSchema(
  'name',
  'shortName',
  'sortOrder',
  'published',
  'sourceUrl',
  'checkedAt',
).fields

export const makeChamberDirectoryWriteStatements = (sql: SqlClient.SqlClient) => ({
  lockGeneralChamberByCode: SqlSchema.findOneOption({
    Request: Schema.String,
    Result: generalChamber.Result,
    execute: code => sql`
      SELECT ${generalChamber.columns}
      FROM ${generalChambers}
      WHERE ${generalChambers.code} = ${code}
      FOR NO KEY UPDATE
    `,
  }),
  findGeneralChamber: SqlSchema.findOneOption({
    Request: GeneralChamberId,
    Result: found,
    execute: id => sql`
      SELECT 1 FROM ${generalChambers} WHERE ${generalChambers.id} = ${id}
    `,
  }),
  insertSession: SqlSchema.findOne({
    Request: newSession,
    Result: createdSession.Result,
    execute: values => sql`
      INSERT INTO ${examSessions} ${sql.insert(values)}
      RETURNING ${createdSession.columns}
    `,
  }),
  lockSession: SqlSchema.findOneOption({
    Request: ExamSessionId,
    Result: lockedSession.Result,
    execute: id => sql`
      SELECT ${lockedSession.columns}
      FROM ${examSessions}
      WHERE ${examSessions.id} = ${id}
      FOR NO KEY UPDATE
    `,
  }),
  updateSession: SqlSchema.void({
    Request: Schema.Struct({ id: ExamSessionId, ...sessionFields }),
    execute: ({ id, ...values }) => sql`
      UPDATE ${examSessions}
      SET ${sql.update(values)}
      WHERE ${examSessions.id} = ${id}
    `,
  }),
  deleteSession: SqlSchema.findAll({
    Request: ExamSessionId,
    Result: found,
    execute: id => sql`
      WITH purged AS (
        DELETE FROM ${processStageDates}
        WHERE ${processStageDates.examSessionId} = ${id}
          AND ${processStageDates.removedAt} IS NOT NULL
      )
      DELETE FROM ${examSessions}
      WHERE ${examSessions.id} = ${id}
      RETURNING 1
    `,
  }),
  checkSession: SqlSchema.findAll({
    Request: Schema.Struct({ id: ExamSessionId, checkedAt: DateTimeUtc }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${examSessions}
      SET ${sql.update(values)}
      WHERE ${examSessions.id} = ${id}
      RETURNING 1
    `,
  }),
  checkDistrictChamber: SqlSchema.findAll({
    Request: Schema.Struct({ id: DistrictChamberId, checkedAt: DateTimeUtc }),
    Result: found,
    execute: ({ id, ...values }) => sql`
      UPDATE ${districtChambers}
      SET ${sql.update(values)}
      WHERE ${districtChambers.id} = ${id}
      RETURNING 1
    `,
  }),
  findDistrictChamberCode: SqlSchema.findAll({
    Request: Schema.String,
    Result: found,
    execute: code => sql`
      SELECT 1 FROM ${districtChambers} WHERE ${districtChambers.code} = ${code}
    `,
  }),
  findDistrictOrder: SqlSchema.findAll({
    Request: Schema.Struct({
      generalChamberId: GeneralChamberId,
      sortOrder: Schema.Int,
      exceptId: Schema.NullOr(DistrictChamberId),
    }),
    Result: found,
    execute: ({ generalChamberId, sortOrder, exceptId }) => sql`
      SELECT 1
      FROM ${districtChambers}
      WHERE ${districtChambers.generalChamberId} = ${generalChamberId}
        AND ${districtChambers.sortOrder} = ${sortOrder}
        AND ${districtChambers.id} IS DISTINCT FROM ${exceptId}
      LIMIT 1
    `,
  }),
  insertDistrictChamber: SqlSchema.findOne({
    Request: districtChambers.insertSchema(
      'generalChamberId',
      'code',
      'name',
      'shortName',
      'sortOrder',
      'published',
      'sourceUrl',
      'checkedAt',
    ),
    Result: createdDistrictChamber.Result,
    execute: values => sql`
      INSERT INTO ${districtChambers} ${sql.insert(values)}
      RETURNING ${createdDistrictChamber.columns}
    `,
  }),
  lockDistrictChamberOwner: SqlSchema.findOneOption({
    Request: DistrictChamberId,
    Result: districtOwner.Result,
    execute: id => sql`
      SELECT ${districtOwner.columns}
      FROM ${districtChambers}
      INNER JOIN ${generalChambers} ON ${generalChambers.id} = ${districtChambers.generalChamberId}
      WHERE ${districtChambers.id} = ${id}
      FOR NO KEY UPDATE
    `,
  }),
  updateDistrictChamber: SqlSchema.void({
    Request: Schema.Struct({ id: DistrictChamberId, ...districtFields }),
    execute: ({ id, ...values }) => sql`
      UPDATE ${districtChambers}
      SET ${sql.update(values)}
      WHERE ${districtChambers.id} = ${id}
    `,
  }),
  deleteDistrictChamber: SqlSchema.findAll({
    Request: DistrictChamberId,
    Result: found,
    execute: id => sql`
      WITH purged AS (
        DELETE FROM ${processStageDates}
        WHERE ${processStageDates.districtChamberId} = ${id}
          AND ${processStageDates.removedAt} IS NOT NULL
      )
      DELETE FROM ${districtChambers}
      WHERE ${districtChambers.id} = ${id}
      RETURNING 1
    `,
  }),
})
