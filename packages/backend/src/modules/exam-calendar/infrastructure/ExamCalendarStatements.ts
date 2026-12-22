import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema } from 'effect'
import { type SqlClient, SqlResolver, SqlSchema } from 'effect/sql'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import * as Table from '~backend/database/Table.js'
import { districtChambers, examSessions } from '~backend/database/tables/exam-calendar.js'
import {
  qualificationPaths,
  specializations,
} from '~backend/database/tables/qualification-paths.js'

const examSessionSummary = Table.select(examSessions.pick('id', 'name'))

const districtChamber = Table.select(districtChambers.pick('id', 'code', 'name', 'shortName'))

const insertedSession = Table.select(examSessions.pick('id'))

export const makeExamSessionStatements = (sql: SqlClient.SqlClient) => ({
  add: SqlSchema.findOne({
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
  lock: SqlSchema.void({
    Request: ExamSessionId,
    execute: id => sql`
      SELECT ${examSessions.id}
      FROM ${examSessions}
      WHERE ${examSessions.id} = ${id}
      LIMIT 1
      FOR SHARE
    `,
  }),
  lockDistrictChamber: SqlSchema.void({
    Request: DistrictChamberId,
    execute: id => sql`
      SELECT ${districtChambers.id}
      FROM ${districtChambers}
      WHERE ${districtChambers.id} = ${id}
      LIMIT 1
      FOR SHARE
    `,
  }),
})

export const makeExamCalendarLookups = (sql: SqlClient.SqlClient) => ({
  session: SqlResolver.request(
    SqlResolver.findById({
      Id: ExamSessionId,
      Result: examSessionSummary.Result,
      ResultId: found => found.id,
      execute: ids => sql`
        SELECT ${examSessionSummary.columns}
        FROM ${examSessions}
        WHERE ${examSessions.id} IN ${sql.in(ids)}
      `,
    }),
  ),
  districtChamber: SqlResolver.request(
    SqlResolver.findById({
      Id: DistrictChamberId,
      Result: districtChamber.Result,
      ResultId: found => found.id,
      execute: ids => sql`
        SELECT ${districtChamber.columns}
        FROM ${districtChambers}
        WHERE ${districtChambers.id} IN ${sql.in(ids)}
      `,
    }),
  ),
})

const sessions = examSessions.as('e')

const chambers = districtChambers.as('d')

const specialized = specializations.as('s')

const paths = qualificationPaths.as('p')

const sessionOption = Table.select(sessions.pick('id', 'name', 'writtenAt', 'isConfirmed'))

export const districtChamberPage = Table.select(
  chambers.pick('id', 'code', 'name', 'shortName', 'sortOrder'),
)

const matchedSession = Table.select(sessions.pick('id'))

const matchedChamber = Table.select(chambers.pick('id'))

const Selection = Schema.Struct({
  includesWrittenExam: Schema.Boolean,
  now: DateTimeUtc,
  today: DateTimeUtc,
})

const PathSession = Schema.Struct({ pathId: QualificationPathId, sessionId: ExamSessionId })

export const makeExamCalendarStatements = (sql: SqlClient.SqlClient) => {
  const selectableFor = ({ includesWrittenExam, now, today }: typeof Selection.Encoded) => {
    const firstExamAt = includesWrittenExam ? sessions.writtenAt : sessions.oralPlanningAt

    return sql`${sessions.published} AND ${sessions.selectionClosesAt} > ${now} AND ${firstExamAt} >= ${today}`
  }

  const pathSessions = sql`
    FROM ${sessions}
    JOIN ${specialized} ON ${specialized.generalChamberId} = ${sessions.generalChamberId}
    JOIN ${paths} ON ${paths.specializationId} = ${specialized.id}
  `

  const sessionKeyset = {
    key: Schema.Struct({ writtenAt: DateTimeUtc, id: ExamSessionId }),
    order: [
      ['writtenAt', sessions.writtenAt, 'asc'],
      ['id', sessions.id, 'asc'],
    ],
  } as const

  return {
    paginateDistrictChambers: cursorQuery(sql, {
      Request: Schema.Struct({ generalChamberId: GeneralChamberId }),
      Result: districtChamberPage.Result,
      key: Schema.Struct({ sortOrder: Schema.Int, id: DistrictChamberId }),
      order: [
        ['sortOrder', chambers.sortOrder, 'asc'],
        ['id', chambers.id, 'asc'],
      ],
      rows: ({ generalChamberId }, window) => sql`
        SELECT ${districtChamberPage.columns}
        FROM ${chambers}
        WHERE ${chambers.generalChamberId} = ${generalChamberId}
          AND ${chambers.published}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    paginateSessions: cursorQuery(sql, {
      Request: Schema.Struct({ ...Selection.fields, specializationId: SpecializationId }),
      Result: sessionOption.Result,
      ...sessionKeyset,
      rows: ({ specializationId, ...selection }, window) => sql`
        SELECT ${sessionOption.columns}
        FROM ${sessions}
        JOIN ${specialized} ON ${specialized.generalChamberId} = ${sessions.generalChamberId}
        WHERE ${specialized.id} = ${specializationId}
          AND ${selectableFor(selection)}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    paginatePathSessions: cursorQuery(sql, {
      Request: Schema.Struct({ ...Selection.fields, pathId: QualificationPathId }),
      Result: sessionOption.Result,
      ...sessionKeyset,
      rows: ({ pathId, ...selection }, window) => sql`
        SELECT ${sessionOption.columns}
        ${pathSessions}
        WHERE ${paths.id} = ${pathId}
          AND ${selectableFor(selection)}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findSelectableSession: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...Selection.fields, ...PathSession.fields }),
      Result: matchedSession.Result,
      execute: ({ pathId, sessionId, ...selection }) => sql`
        SELECT ${matchedSession.columns}
        ${pathSessions}
        WHERE ${paths.id} = ${pathId}
          AND ${sessions.id} = ${sessionId}
          AND ${selectableFor(selection)}
        LIMIT 1
      `,
    }),
    findPublishedSession: SqlSchema.findOneOption({
      Request: PathSession,
      Result: matchedSession.Result,
      execute: ({ pathId, sessionId }) => sql`
        SELECT ${matchedSession.columns}
        ${pathSessions}
        WHERE ${paths.id} = ${pathId}
          AND ${sessions.id} = ${sessionId}
          AND ${sessions.published}
        LIMIT 1
      `,
    }),
    findPathDistrictChamber: SqlSchema.findOneOption({
      Request: Schema.Struct({
        pathId: QualificationPathId,
        districtChamberId: DistrictChamberId,
      }),
      Result: matchedChamber.Result,
      execute: ({ pathId, districtChamberId }) => sql`
        SELECT ${matchedChamber.columns}
        FROM ${chambers}
        JOIN ${specialized} ON ${specialized.generalChamberId} = ${chambers.generalChamberId}
        JOIN ${paths} ON ${paths.specializationId} = ${specialized.id}
        WHERE ${paths.id} = ${pathId}
          AND ${chambers.id} = ${districtChamberId}
          AND ${chambers.published}
        LIMIT 1
      `,
    }),
  }
}
