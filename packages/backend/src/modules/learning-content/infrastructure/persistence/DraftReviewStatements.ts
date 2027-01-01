import { Uuid } from '@inzpro/domain/common/id'
import {
  importancePriority,
  popularityPriority,
} from '@inzpro/domain/modules/candidates/editorial-filters'
import { inForceSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import { topicOralCategory } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  writtenQuestionRevision,
  oralQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { verificationFailed } from '@inzpro/domain/modules/learning-content/question-draft'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  pathQuestions,
  pathOralQuestions,
  questionReferences,
  oralQuestions,
  oralQuestionCategories,
  oralKnowledgeCheckOptions,
  oralKnowledgeChecks,
  oralKnowledgeCheckRevisions,
  pathOralCategories,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import { questionRevisions, oralRevisions } from '~backend/database/tables/learning-content.js'
import {
  referenceDocuments,
  documentSectionContents,
  pathScopeDocuments,
} from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

import {
  ReviewCheckOption,
  ReviewUnitRow,
  ReviewDetails,
  ReleasedDraft,
} from '../../application/ports/DraftReviewRepository.js'
import {
  ReviewRequest,
  ClaimRequest,
  RouteRequest,
  CorrectionRequest,
} from '../../application/ports/DraftReviewRepository.js'
import {
  DraftReview,
  ClaimedDraft,
  ReviewTarget,
  DraftHistoryEntry,
  blockDraft,
} from '../../domain/DraftReview.js'
import { makeQueueReadStatements } from './QueueReadStatements.js'

const forKind = (
  sql: SqlClient.SqlClient,
  kind: typeof writtenQuestionRevision | typeof oralQuestionRevision,
) => {
  const r = kind === writtenQuestionRevision ? questionRevisions : oralRevisions
  const fields = sql`${kind}::text AS kind, ${r.id} AS revision_id, ${r.questionId}, ${r.draftVersion} AS version, COALESCE(${r.review}->'reasons','[]'::jsonb) AS reasons`
  const written = kind === writtenQuestionRevision
  const paths = written ? pathQuestions : pathOralQuestions
  const reference = questionReferences
  const document = referenceDocuments
  const section = documentSectionContents
  const subunit = documentSectionContents.as('subunit')
  const scope = pathScopeDocuments
  const question = written ? writtenQuestions : oralQuestions
  const category = oralQuestionCategories
  const basis = oralRevisions.as('basis')
  const option = oralKnowledgeCheckOptions
  const check = oralKnowledgeChecks
  const revision = oralKnowledgeCheckRevisions
  const scopeForPath = sql`${scope.scopeVersionId} = path_scope_version(${paths.qualificationPathId}, NULL)`

  const { joins, reports, pathScope, matches } = makeQueueReadStatements(sql, written)

  const eligible = written
    ? sql`EXISTS (
 SELECT 1 FROM ${scope}
 WHERE ${scopeForPath}
 AND ${scope.documentId} = ${writtenQuestions.documentId}
 )`
    : sql`EXISTS (
 SELECT 1 FROM ${pathOralCategories}
 WHERE ${pathOralCategories.qualificationPathId} = ${paths.qualificationPathId}
 AND ${pathOralCategories.categoryId} = ${oralQuestions.categoryId}
 ) AND (${category.documentId} IS NULL OR EXISTS (
 SELECT 1 FROM ${scope}
 WHERE ${scopeForPath}
 AND ${scope.documentId} = ${category.documentId}
 ))`

  return {
    units: SqlSchema.findAll({
      Request: ReviewRequest,
      Result: ReviewUnitRow,
      execute: ({ revisionId, questionId }) => sql`
 SELECT ${reference.position}, ${reference.address}, ${document.currentEditionId} AS edition_id,
 cited.content,
 NOT EXISTS (
 SELECT 1 FROM ${paths}
 WHERE ${paths.questionId} = ${questionId}
 AND NOT EXISTS (
 SELECT 1 FROM ${scope}
 WHERE ${scopeForPath}
 AND ${scope.documentId} = ${document.id}
 AND COALESCE(${scope.editionId}, ${document.currentEditionId}) = ${document.currentEditionId}
 )
 ) AS in_scope
 FROM ${reference}
 JOIN ${document} ON ${document.id} = ${reference.documentId}
 LEFT JOIN LATERAL (
 WITH RECURSIVE subtree(address, content, place) AS (
   SELECT ${section.address}, ${section.content}, ARRAY[]::int[]
   FROM ${section}
   WHERE ${section.editionId} = ${document.currentEditionId}
     AND ${section.address} = ${reference.address}
     AND ${section.status} = ${inForceSection}
   UNION ALL
   SELECT ${subunit.address}, ${subunit.content}, subtree.place || ${subunit.position}
   FROM subtree
   JOIN ${subunit} ON ${subunit.editionId} = ${document.currentEditionId}
     AND ${subunit.parentAddress} = subtree.address
     AND ${subunit.status} = ${inForceSection}
 )
 SELECT content, place FROM subtree WHERE content IS NOT NULL
 ) AS cited ON TRUE
 WHERE ${written ? reference.writtenRevisionId : reference.oralRevisionId} = ${revisionId}
 AND ${reference.isCritical}
 ORDER BY ${reference.position}, cited.place`,
    }),
    checks: SqlSchema.findAll({
      Request: Schema.Struct({ questionId: Uuid }),
      Result: ReviewCheckOption,
      execute: ({ questionId }) => sql`
      SELECT ${revision.id}, ${revision.prompt}, ${revision.explanation}, ${option.text}, ${option.isCorrect}
      FROM ${check}
      JOIN ${revision} ON ${revision.id} = ${check.currentRevisionId}
      JOIN ${option} ON ${option.knowledgeCheckRevisionId} = ${revision.id}
      JOIN ${oralQuestions} ON ${oralQuestions.id} = ${check.questionId}
      JOIN ${oralRevisions} ON ${oralRevisions.id} = ${oralQuestions.currentRevisionId}
      JOIN ${basis} ON ${basis.id} = ${revision.oralRevisionId}
      WHERE ${check.questionId} = ${questionId}
        AND ${revision.withdrawnAt} IS NULL
        AND ${basis.substantiveRevisionId} = ${oralRevisions.substantiveRevisionId}
      ORDER BY ${revision.id}, ${option.optionPosition}`,
    }),
    details: SqlSchema.findOne({
      Request: ReviewTarget,
      Result: ReviewDetails,
      execute: ({ revisionId }) => sql`
 SELECT (
 ${r.classification}->>'difficulty' IS NOT NULL
 AND ${
   written
     ? sql`TRUE`
     : sql`${r.classification}->>'drawing' IS NOT NULL
 AND ${r.classification}->>'experience' IS NOT NULL
 AND ${r.classification}->>'calculation' IS NOT NULL`
 }
 AND EXISTS (SELECT 1 FROM ${paths} WHERE ${paths.questionId} = ${r.questionId})
 AND NOT EXISTS (
   SELECT 1 FROM ${paths}
   WHERE ${paths.questionId} = ${r.questionId}
     AND (NOT (${eligible}) OR NOT EXISTS (
       SELECT 1 FROM jsonb_array_elements(${r.classification}->'importance') entry
       WHERE entry->>'pathId' = ${paths.qualificationPathId}::text
     ))
 )
 ) AS complete,
 ${written ? sql`FALSE` : sql`${category.kind} = ${topicOralCategory}`} AS expert_allowed,
 ${r.reviewBlocker} AS blocker
 FROM ${r}
 JOIN ${question} ON ${question.id} = ${r.questionId}
 ${written ? sql`` : sql`JOIN ${category} ON ${category.id} = ${oralQuestions.categoryId}`}
 WHERE ${r.id} = ${revisionId}`,
    }),
    lockAvailable: ({
      now,
      state,
      limit,
      revisionId,
      ...filters
    }: typeof ClaimRequest.Encoded) => sql`
 SELECT ${r.id} AS queue_id, ${kind}::text AS kind, ${r.createdAt} AS queue_time,
 ${filters.priority === popularityPriority ? sql`-${reports}` : sql`0`} AS popularity,
 ${filters.priority === importancePriority ? sql`(SELECT MIN(CASE entry->>'importance' WHEN 'core' THEN 1 WHEN 'standard' THEN 2 ELSE 3 END) ${pathScope(filters)})` : sql`0`} AS importance
 FROM ${r} ${joins}
 WHERE ${r.publishedAt} IS NULL
   AND ${r.reviewBlocker} IS NULL
   AND ${r.withdrawnAt} IS NULL
   AND ${r.verifiedAt} IS NULL
   ${matches(filters)}
   ${revisionId ? sql`AND ${r.id} = ${revisionId}` : sql``}
   AND (${r.review} IS NOT NULL) = ${state === verificationFailed}
   AND (${r.claimedBy} IS NULL OR ${r.claimUntil} <= ${now})
 ORDER BY popularity, importance, queue_time, queue_id
 LIMIT ${limit}
 FOR UPDATE OF ${r} SKIP LOCKED`,
    assign: ({ actorId, clientId, until }: typeof ClaimRequest.Encoded) => sql`
 ${written ? sql`UPDATE ${questionRevisions}` : sql`UPDATE ${oralRevisions}`}
 SET ${Table.names(r.claimedBy)} = ${actorId},
     ${Table.names(r.claimClient)} = ${clientId},
     ${Table.names(r.claimUntil)} = ${until}
 WHERE ${r.id} IN (SELECT queue_id FROM selected WHERE kind=${kind})
 RETURNING ${fields}`,
    failedReview: SqlSchema.findOne({
      Request: CorrectionRequest.fields.revisionId,
      Result: Table.select(questionRevisions.pick('review')).Result,
      execute: revisionId => sql`SELECT ${r.review} FROM ${r} WHERE ${r.id}=${revisionId}`,
    }),
    appendHistory: SqlSchema.void({
      Request: Schema.Struct({
        revisionId: CorrectionRequest.fields.revisionId,
        entry: Schema.fromJsonString(DraftHistoryEntry),
      }),
      execute: ({ revisionId, entry }) => sql`
        ${written ? sql`UPDATE ${questionRevisions}` : sql`UPDATE ${oralRevisions}`}
        SET ${Table.names(r.reviewHistory)} = ${r.reviewHistory} || ${entry}::jsonb
        WHERE ${r.id}=${revisionId}`,
    }),
    route: SqlSchema.findOneOption({
      Request: RouteRequest,
      Result: Schema.Struct({}),
      execute: ({
        action,
        actorId,
        clientId,
        revisionId,
        questionId,
        version,
        state,
        reason,
        now,
      }) => sql`
        ${written ? sql`UPDATE ${questionRevisions}` : sql`UPDATE ${oralRevisions}`}
        SET ${Table.names(r.reviewBlocker)} = ${action === blockDraft ? reason : null},
            ${Table.names(r.claimedBy)}=NULL,${Table.names(r.claimClient)}=NULL,${Table.names(r.claimUntil)}=NULL
        WHERE ${r.id}=${revisionId} AND ${r.questionId}=${questionId} AND ${r.draftVersion}=${version}
          AND ${r.publishedAt} IS NULL AND ${r.verifiedAt} IS NULL AND ${r.withdrawnAt} IS NULL
          AND (${r.review} IS NOT NULL)=${state === verificationFailed}
          AND ${action === blockDraft ? sql`${r.reviewBlocker} IS NULL AND ${r.claimedBy}=${actorId} AND ${r.claimClient}=${clientId} AND ${r.claimUntil}>${now}` : sql`${r.reviewBlocker} IS NOT NULL`}
        RETURNING 1`,
    }),
    release: SqlSchema.findOneOption({
      Request: ReviewTarget,
      Result: ReleasedDraft,
      execute: ({ revisionId, questionId, version }) => sql`
        ${written ? sql`UPDATE ${questionRevisions}` : sql`UPDATE ${oralRevisions}`}
        SET ${Table.names(r.reviewBlocker)} = NULL
        WHERE ${r.id}=${revisionId} AND ${r.questionId}=${questionId} AND ${r.draftVersion}=${version}
          AND ${r.publishedAt} IS NULL AND ${r.verifiedAt} IS NULL AND ${r.withdrawnAt} IS NULL
          AND ${r.reviewBlocker} IS NOT NULL
        RETURNING (${r.review} IS NOT NULL) AS failed_review`,
    }),
    lock: SqlSchema.findOneOption({
      Request: ReviewRequest,
      Result: ClaimedDraft,
      execute: ({ actorId, clientId, revisionId, questionId, version, now }) => sql`
 SELECT ${fields}
 FROM ${r}
 WHERE ${r.id} = ${revisionId}
   AND ${r.questionId} = ${questionId}
   AND ${r.draftVersion} = ${version}
   AND ${r.publishedAt} IS NULL
   AND ${r.verifiedAt} IS NULL
   AND ((${r.review} IS NULL AND (${r.claimedBy} IS NULL OR ${r.claimUntil} <= ${now}))
        OR (${r.claimedBy} = ${actorId} AND ${r.claimClient} = ${clientId} AND ${r.claimUntil} > ${now}))
 FOR UPDATE`,
    }),
    record: SqlSchema.void({
      Request: Schema.Struct({
        ...ReviewRequest.fields,
        review: Schema.fromJsonString(DraftReview),
      }),
      execute: ({ revisionId, review, actorId }) => sql`
 ${written ? sql`UPDATE ${questionRevisions}` : sql`UPDATE ${oralRevisions}`}
 SET ${Table.names(r.review)} = ${review}::jsonb,
     ${Table.names(r.reviewedBy)} = ${actorId},
     ${Table.names(r.claimedBy)} = NULL,
     ${Table.names(r.claimClient)} = NULL,
     ${Table.names(r.claimUntil)} = NULL
 WHERE ${r.id} = ${revisionId}`,
    }),
  }
}

export const makeDraftReviewStatements = (sql: SqlClient.SqlClient) => {
  const written = forKind(sql, writtenQuestionRevision)
  const oral = forKind(sql, oralQuestionRevision)

  return {
    [writtenQuestionRevision]: written,
    [oralQuestionRevision]: oral,
    lockClaims: SqlSchema.findAll({
      Request: ClaimRequest,
      Result: ClaimedDraft,
      execute: input => sql`
 WITH written AS (${written.lockAvailable(input)}),
 oral AS (${oral.lockAvailable(input)}),
 selected AS (
   SELECT * FROM written
   UNION ALL SELECT * FROM oral
   ORDER BY popularity, importance, queue_time, queue_id
   LIMIT ${input.limit}
 ),
 assigned_written AS (${written.assign(input)}),
 assigned_oral AS (${oral.assign(input)})
 SELECT assigned.* FROM (
   SELECT * FROM assigned_written
   UNION ALL SELECT * FROM assigned_oral
 ) assigned
 JOIN selected ON selected.queue_id=assigned.revision_id AND selected.kind=assigned.kind
 ORDER BY selected.popularity, selected.importance, selected.queue_time, selected.queue_id`,
    }),
  }
}
