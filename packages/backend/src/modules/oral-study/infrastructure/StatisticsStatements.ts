import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { oralSelfAssessmentStatistics } from '~backend/database/tables/oral-study.js'

const selfAssessmentStatistic = Table.select(
  oralSelfAssessmentStatistics.pick('studyDay', 'selfAssessment', 'assessmentCount'),
)

export const makeStatisticsStatements = (sql: SqlClient.SqlClient) => ({
  findSelfAssessmentStatistics: SqlSchema.findAll({
    Request: OralRevisionId,
    Result: selfAssessmentStatistic.Result,
    execute: oralRevisionId => sql`
      SELECT ${selfAssessmentStatistic.columns}
      FROM ${oralSelfAssessmentStatistics}
      WHERE ${oralSelfAssessmentStatistics.oralRevisionId} = ${oralRevisionId}
      ORDER BY ${oralSelfAssessmentStatistics.studyDay}, ${oralSelfAssessmentStatistics.selfAssessment}
    `,
  }),
  addSelfAssessment: SqlSchema.void({
    Request: Schema.Struct({
      oralRevisionId: OralRevisionId,
      studyDay: DateTimeUtc,
      selfAssessment: OralSelfAssessment,
    }),
    execute: ({ oralRevisionId, studyDay, selfAssessment }) => sql`
      INSERT INTO ${oralSelfAssessmentStatistics} (${Table.names(
        oralSelfAssessmentStatistics.oralRevisionId,
        oralSelfAssessmentStatistics.studyDay,
        oralSelfAssessmentStatistics.selfAssessment,
        oralSelfAssessmentStatistics.assessmentCount,
      )})
      VALUES (${oralRevisionId}, ${studyDay}, ${selfAssessment}, 1)
      ON CONFLICT (${Table.names(
        oralSelfAssessmentStatistics.oralRevisionId,
        oralSelfAssessmentStatistics.studyDay,
        oralSelfAssessmentStatistics.selfAssessment,
      )}) DO UPDATE
      SET ${Table.names(oralSelfAssessmentStatistics.assessmentCount)} = ${oralSelfAssessmentStatistics.assessmentCount} + 1
    `,
  }),
})
