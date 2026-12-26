import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  districtChambers,
  examSessions,
  qualificationPaths,
  specializations,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const paths = qualificationPaths.as('p')
const specialized = specializations.as('s')

const lockedPath = Table.select(paths.pick('id'))

export const makeQualificationLockStatements = (sql: SqlClient.SqlClient) => ({
  lockPathShared: SqlSchema.void({
    Request: QualificationPathId,
    execute: id => sql`
      SELECT ${lockedPath.columns}
      FROM ${paths}
      JOIN ${specialized} ON ${specialized.id} = ${paths.specializationId}
      WHERE ${paths.id} = ${id}
      LIMIT 1
      FOR SHARE OF p, s
    `,
  }),
  lockPathExclusive: SqlSchema.void({
    Request: QualificationPathId,
    execute: id => sql`
      SELECT ${lockedPath.columns}
      FROM ${paths}
      WHERE ${paths.id} = ${id}
      LIMIT 1
      FOR NO KEY UPDATE
    `,
  }),
  lockSession: SqlSchema.void({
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
