import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralKnowledgeCheckStatistics,
  oralSelfAssessmentStatistics,
} from '~backend/database/tables/oral-study.js'
import * as Table from '~backend/runtime/database/Table.js'

export const makeStatisticsWriteStatements = (sql: SqlClient.SqlClient) => ({
  addAssessmentStatistic: SqlSchema.void({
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
  addCheckStatistic: SqlSchema.void({
    Request: Schema.Struct({
      knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
      studyDay: DateTimeUtc,
      correctCount: Schema.Int,
    }),
    execute: ({ knowledgeCheckRevisionId, studyDay, correctCount }) => sql`
      INSERT INTO ${oralKnowledgeCheckStatistics} (${Table.names(
        oralKnowledgeCheckStatistics.knowledgeCheckRevisionId,
        oralKnowledgeCheckStatistics.studyDay,
        oralKnowledgeCheckStatistics.answerCount,
        oralKnowledgeCheckStatistics.correctCount,
      )})
      VALUES (${knowledgeCheckRevisionId}, ${studyDay}, 1, ${correctCount})
      ON CONFLICT (${Table.names(
        oralKnowledgeCheckStatistics.knowledgeCheckRevisionId,
        oralKnowledgeCheckStatistics.studyDay,
      )}) DO UPDATE
      SET ${Table.names(oralKnowledgeCheckStatistics.answerCount)} = ${oralKnowledgeCheckStatistics.answerCount} + 1,
        ${Table.names(oralKnowledgeCheckStatistics.correctCount)} = ${oralKnowledgeCheckStatistics.correctCount} + ${oralKnowledgeCheckStatistics.as('excluded').correctCount}
    `,
  }),
})
