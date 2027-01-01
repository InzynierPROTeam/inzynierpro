import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  imageRequests as image,
  questionAnswers,
} from '~backend/database/tables/learning-content.js'
import {
  questionRevisions,
  oralRevisions,
  pathQuestions,
  pathOralQuestions,
  writtenQuestions,
  oralQuestions,
  oralQuestionCategories as category,
} from '~backend/database/tables/learning-content.js'
import {
  qualificationPaths as path,
  specializations as specialty,
  qualificationKinds as qualification,
  qualificationScopes as extent,
} from '~backend/database/tables/qualifications.js'

import { ProgressRequest, DraftProgress } from '../../application/ports/ContentProposalReader.js'
import type { EditorialFilters } from '../../domain/EditorialFilters.js'

export const makeQueueReadStatements = (sql: SqlClient.SqlClient, written: boolean) => {
  const r = written ? questionRevisions : oralRevisions
  const question = written ? writtenQuestions : oralQuestions
  const paths = written ? pathQuestions : pathOralQuestions

  const pending = r.as('pending')

  const available = (now: (typeof ProgressRequest.Encoded)['now']) => sql`${r.publishedAt} IS NULL
     AND ${r.reviewBlocker} IS NULL AND ${r.verifiedAt} IS NULL
     AND (${r.claimUntil} IS NULL OR ${r.claimUntil} <= ${now})`

  const joins = sql`JOIN ${question} ON ${question.id}=${r.questionId}
 ${written ? sql`` : sql`JOIN ${category} ON ${category.id}=${oralQuestions.categoryId}`}`

  const reports = sql`study_report_count(${r.questionId})`

  const answer = written
    ? sql`EXISTS (SELECT 1 FROM ${questionAnswers} WHERE ${questionAnswers.questionRevisionId}=${r.id})`
    : sql`${oralRevisions.answer} IS NOT NULL`

  const pathScope = (f: typeof EditorialFilters.Encoded) => sql`
 FROM ${paths}
 JOIN ${path} ON ${path.id}=${paths.qualificationPathId}
 JOIN ${specialty} ON ${specialty.id}=${path.specializationId}
 JOIN ${qualification} ON ${qualification.id}=${path.qualificationKindId}
 JOIN ${extent} ON ${extent.id}=${path.qualificationScopeId}
 LEFT JOIN LATERAL jsonb_array_elements(${r.classification}->'importance') entry ON entry->>'pathId'=${path.id}::text
 WHERE ${paths.questionId}=${r.questionId}
 ${f.path ? sql`AND (${path.id}::text=${f.path} OR (split_part(${f.path},'/',2)=${specialty.code} AND split_part(${f.path},'/',3)=${qualification.code} AND split_part(${f.path},'/',4)=${extent.code}))` : sql``}
 ${f.specialty ? sql`AND ${specialty.code}=${f.specialty}` : sql``}
 ${f.importance ? sql`AND entry->>'importance'=${f.importance}` : sql``}`

  const categoryFilter = (f: typeof EditorialFilters.Encoded) => {
    if (written && (f.categoryId || f.subcategoryId)) {
      return sql`AND FALSE`
    }

    return sql`${f.categoryId ? sql`AND ${oralQuestions.categoryId}=${f.categoryId}` : sql``}
 ${f.subcategoryId ? sql`AND ${oralQuestions.subcategoryId}=${f.subcategoryId}` : sql``}`
  }

  const matches = (f: typeof EditorialFilters.Encoded) => sql`
 ${f.kind && f.kind !== (written ? 'written' : 'oral') ? sql`AND FALSE` : sql``}
 ${f.documentId ? sql`AND ${written ? writtenQuestions.documentId : category.documentId}=${f.documentId}` : sql``}
 ${categoryFilter(f)}
 ${f.path || f.specialty || f.importance ? sql`AND EXISTS (SELECT 1 ${pathScope(f)})` : sql``}
 ${f.difficulty ? sql`AND ${r.classification}->>'difficulty'=${String(f.difficulty)}` : sql``}
 ${f.requiresDrawing !== undefined ? sql`AND ${r.classification}->>'drawing'=${String(f.requiresDrawing)}` : sql``}
 ${f.requiresCalculation !== undefined ? sql`AND ${r.classification}->>'calculation'=${String(f.requiresCalculation)}` : sql``}
 ${f.requiresExperience !== undefined ? sql`AND ${r.classification}->>'experience'=${String(f.requiresExperience)}` : sql``}
 ${f.hasAnswer !== undefined ? sql`AND (${answer})=${f.hasAnswer}` : sql``}
 ${f.popularity ? sql`AND CASE WHEN ${reports}=0 THEN 'unobserved' WHEN ${reports}=1 THEN 'single' WHEN ${reports}<5 THEN 'medium' ELSE 'high' END=${f.popularity}` : sql``}`

  return {
    joins,
    reports,
    pathScope,
    matches,
    progress: SqlSchema.findOne({
      Request: ProgressRequest,
      Result: DraftProgress,
      execute: ({ now, ...filters }) => sql`
 SELECT COUNT(*) FILTER (WHERE ${available(now)} AND ${r.review} IS NULL)::int AS verification,
 COUNT(*) FILTER (WHERE ${available(now)} AND ${r.review} IS NOT NULL)::int AS corrections,
 COUNT(*) FILTER (WHERE ${r.publishedAt} IS NULL AND ${r.verifiedAt} IS NOT NULL)::int AS verified,
 COUNT(*) FILTER (WHERE ${r.publishedAt} IS NOT NULL AND ${r.id}=${question.currentRevisionId})::int AS published,
 COALESCE(SUM(requests.total),0)::int AS images
 FROM ${r} ${joins}
 LEFT JOIN (
   SELECT ${image.proposal}->>'questionId' AS target, COUNT(*) AS total
   FROM ${image}
   WHERE ${image.status}='confirmed'
     AND ${image.assetId} IS NULL
     AND ${image.draftId} IS NULL
   GROUP BY ${image.proposal}->>'questionId'
 ) requests ON requests.target=${r.questionId}::text
   AND (${r.publishedAt} IS NULL OR NOT EXISTS (
     SELECT 1 FROM ${pending}
     WHERE ${pending.questionId}=${r.questionId}
       AND ${pending.publishedAt} IS NULL
   ))
 WHERE (${r.publishedAt} IS NULL OR ${r.id}=${question.currentRevisionId})
 AND ${r.withdrawnAt} IS NULL
 ${matches(filters)}`,
    }),
  }
}
