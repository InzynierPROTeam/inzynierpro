import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import {
  ChamberWorkTargetType,
  workTargetDistrictChamber,
  workTargetGeneralChamber,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  chamberOffices,
  chamberWebsites,
  districtChambers,
  examSessions,
  generalChambers,
  processStageDates,
  processStages,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const contact = Table.select({
  chamberType: Table.expression(ChamberWorkTargetType)`contacts.chamber_type`,
  chamberId: Table.expression(Uuid)`contacts.chamber_id`,
  shortName: Table.expression(Schema.String)`contacts.short_name`,
  oldestCheckedAt: Table.expression(Schema.DateTimeUtcFromDate)`min(contacts.checked_at)`,
})

const session = Table.select({
  examSessionId: Table.expression(ExamSessionId)`${examSessions.id}`,
  generalChamberId: Table.expression(GeneralChamberId)`${generalChambers.id}`,
  shortName: generalChambers.shortName,
  writtenAt: examSessions.writtenAt,
  isConfirmed: examSessions.isConfirmed,
  stageDates: Table.expression(Schema.Int)`count(${processStageDates.id})::int`,
  unconfirmedStageDates: Table.expression(
    Schema.Int,
  )`count(${processStageDates.id}) FILTER (WHERE NOT ${processStageDates.isConfirmed})::int`,
})

export const makeChamberDataStatements = (sql: SqlClient.SqlClient) => {
  const records = sql`(
    SELECT
      ${chamberOffices.generalChamberId} AS general_chamber_id,
      ${chamberOffices.districtChamberId} AS district_chamber_id,
      ${chamberOffices.checkedAt} AS checked_at
    FROM ${chamberOffices}
    WHERE ${chamberOffices.published}
    UNION ALL
    SELECT
      ${chamberWebsites.generalChamberId},
      ${chamberWebsites.districtChamberId},
      ${chamberWebsites.checkedAt}
    FROM ${chamberWebsites}
    WHERE ${chamberWebsites.published}
  ) AS records`

  const shownStageDate = sql`
    ${processStageDates.examSessionId} = ${examSessions.id}
    AND ${processStageDates.removedAt} IS NULL
    AND EXISTS (
      SELECT 1
      FROM ${processStages}
      WHERE ${processStages.id} = ${processStageDates.stageId}
        AND ${processStages.published}
    )
    AND (
      ${processStageDates.districtChamberId} IS NULL
      OR EXISTS (
        SELECT 1
        FROM ${districtChambers}
        WHERE ${districtChambers.id} = ${processStageDates.districtChamberId}
          AND ${districtChambers.published}
      )
    )
  `

  return {
    findContactChecks: SqlSchema.findAll({
      Request: Schema.Void,
      Result: contact.Result,
      execute: () => sql`
        SELECT ${contact.columns}
        FROM (
          SELECT
            ${workTargetGeneralChamber} AS chamber_type,
            ${generalChambers.id} AS chamber_id,
            ${generalChambers.shortName} AS short_name,
            records.checked_at
          FROM ${records}
          JOIN ${generalChambers} ON ${generalChambers.id} = records.general_chamber_id
          UNION ALL
          SELECT
            ${workTargetDistrictChamber},
            ${districtChambers.id},
            ${districtChambers.shortName},
            records.checked_at
          FROM ${records}
          JOIN ${districtChambers} ON ${districtChambers.id} = records.district_chamber_id
          WHERE ${districtChambers.published}
        ) AS contacts
        GROUP BY contacts.chamber_type, contacts.chamber_id, contacts.short_name
        ORDER BY contacts.short_name, contacts.chamber_id
      `,
    }),
    findUpcomingSessions: SqlSchema.findAll({
      Request: UtcIsoDateTime,
      Result: session.Result,
      execute: now => sql`
        SELECT ${session.columns}
        FROM ${examSessions}
        JOIN ${generalChambers} ON ${generalChambers.id} = ${examSessions.generalChamberId}
        LEFT JOIN ${processStageDates} ON ${shownStageDate}
        WHERE ${examSessions.published}
          AND ${examSessions.writtenAt} > ${now}
        GROUP BY ${generalChambers.id}, ${examSessions.id}
        ORDER BY ${examSessions.writtenAt}, ${examSessions.id}
      `,
    }),
  }
}
