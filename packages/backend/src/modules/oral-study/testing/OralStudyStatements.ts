import type { UserId } from '@inzpro/domain/modules/identity/user'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Schema } from 'effect'
import { type SqlClient as SqlClientService, SqlClient, SqlSchema } from 'effect/sql'
import {
  oralKnowledgeCheckStatistics,
  oralReviewStates,
  oralSelfAssessmentStatistics,
} from '~backend/database/tables/oral-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const selfAssessmentStatistic = Table.select(
  oralSelfAssessmentStatistics.pick('studyDay', 'selfAssessment', 'assessmentCount'),
)

const checkStatistic = Table.select(
  oralKnowledgeCheckStatistics.pick('studyDay', 'answerCount', 'correctCount'),
)

const reviewState = Table.select(
  oralReviewStates.pick(
    'substantiveRevisionId',
    'rulesVersion',
    'dueAt',
    'lastReviewAt',
    'state',
    'scheduleStatus',
    'reps',
    'lapses',
  ),
)

const PathQuestion = Schema.Struct({
  userId: Schema.String,
  pathId: Schema.String,
  questionId: OralQuestionId,
})

const statements = Effect.map(SqlClient.SqlClient, (sql: SqlClientService.SqlClient) => ({
  findSelfAssessmentStatistics: SqlSchema.findAll({
    Request: OralRevisionId,
    Result: selfAssessmentStatistic.Result,
    execute: oralRevisionId => sql`
      SELECT ${selfAssessmentStatistic.columns}
      FROM ${oralSelfAssessmentStatistics}
      WHERE ${oralSelfAssessmentStatistics.oralRevisionId} = ${oralRevisionId}
      ORDER BY ${oralSelfAssessmentStatistics.studyDay},
        ${oralSelfAssessmentStatistics.selfAssessment}
    `,
  }),
  findCheckStatistics: SqlSchema.findAll({
    Request: OralKnowledgeCheckRevisionId,
    Result: checkStatistic.Result,
    execute: revisionId => sql`
      SELECT ${checkStatistic.columns}
      FROM ${oralKnowledgeCheckStatistics}
      WHERE ${oralKnowledgeCheckStatistics.knowledgeCheckRevisionId} = ${revisionId}
      ORDER BY ${oralKnowledgeCheckStatistics.studyDay}
    `,
  }),
  findReviewState: SqlSchema.findOneOption({
    Request: PathQuestion,
    Result: reviewState.Result,
    execute: ({ userId, pathId, questionId }) => sql`
      SELECT ${reviewState.columns}
      FROM ${oralReviewStates}
      WHERE ${oralReviewStates.userId} = ${userId}
        AND ${oralReviewStates.qualificationPathId} = ${pathId}
        AND ${oralReviewStates.questionId} = ${questionId}
    `,
  }),
}))

export const selfAssessmentStatisticsOf = (oralRevisionId: OralRevisionId) =>
  Effect.flatMap(statements, ({ findSelfAssessmentStatistics }) =>
    findSelfAssessmentStatistics(oralRevisionId),
  )

export const checkStatisticsOf = (revisionId: OralKnowledgeCheckRevisionId) =>
  Effect.flatMap(statements, ({ findCheckStatistics }) => findCheckStatistics(revisionId))

export const reviewStateOf = (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: OralQuestionId,
) =>
  Effect.flatMap(statements, ({ findReviewState }) =>
    findReviewState({ userId, pathId, questionId }),
  )
