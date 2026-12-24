import { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { oralStudySelfAssessments } from '~backend/database/tables/oral-study.js'

const selfAssessmentXp = Table.select(oralStudySelfAssessments.pick('earnedXp'))

const findSelfAssessmentXp = (sql: SqlClient.SqlClient) =>
  SqlSchema.findAll({
    Request: OralStudySessionId,
    Result: selfAssessmentXp.Result,
    execute: sessionId => sql`
      SELECT ${selfAssessmentXp.columns}
      FROM ${oralStudySelfAssessments}
      WHERE ${oralStudySelfAssessments.studySessionId} = ${sessionId}
    `,
  })

export const selfAssessmentXpOf = Effect.fnUntraced(function* (sessionId: OralStudySessionId) {
  const sql = yield* SqlClient.SqlClient
  const rows = yield* findSelfAssessmentXp(sql)(sessionId)

  return rows.map(({ earnedXp }) => earnedXp)
})
