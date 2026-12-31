import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

import { makeKnowledgeCheckCatalogueStatements } from '../infrastructure/persistence/KnowledgeCheckCatalogueReadStatements.js'
import { makeOralCatalogueStatements } from '../infrastructure/persistence/OralCatalogueReadStatements.js'
import { makeReferenceCatalogueStatements } from '../infrastructure/persistence/ReferenceCatalogueReadStatements.js'

export const referenceCatalogueStatements = Effect.map(
  SqlClient.SqlClient,
  makeReferenceCatalogueStatements,
)

export const oralCatalogueStatements = Effect.map(SqlClient.SqlClient, makeOralCatalogueStatements)

export const knowledgeCheckCatalogueStatements = Effect.map(
  SqlClient.SqlClient,
  makeKnowledgeCheckCatalogueStatements,
)

type QuestionKind = 'written_question' | 'oral_question' | 'knowledge_check'

export const insertAccount = Effect.fnUntraced(function* (id: UserId, name: string) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO users (id, name, email) VALUES (${id}, ${name}, ${`${id}@example.com`})`
})

export const insertTask = Effect.fnUntraced(function* (task: {
  readonly id: Uuid
  readonly title: string
  readonly status: 'open' | 'in_progress' | 'done' | 'dismissed'
  readonly priority: 'urgent' | 'high' | 'normal' | 'low'
}) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO work_items (id, kind, title, status, priority)
    VALUES (${task.id}, 'task', ${task.title}, ${task.status}, ${task.priority})`
})

export const insertIssue = Effect.fnUntraced(function* (id: Uuid, questionId: Uuid) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO work_items (id, kind, status, priority, question_id)
    VALUES (${id}, 'question_issue', 'open', 'normal', ${questionId})`
})

export const insertTarget = Effect.fnUntraced(function* (
  itemId: Uuid,
  type: QuestionKind,
  targetId: Uuid,
) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO work_targets (item_id, type, target_id)
    VALUES (${itemId}, ${type}, ${targetId})`
})

const revisionColumns = {
  written_question: 'question_revision_id',
  oral_question: 'oral_revision_id',
  knowledge_check: 'knowledge_check_revision_id',
} as const

export const insertReport = Effect.fnUntraced(function* (report: {
  readonly id: Uuid
  readonly itemId: Uuid
  readonly pathId: QualificationPathId
  readonly type: QuestionKind
  readonly revisionId: Uuid
}) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO question_reports
      (id, qualification_path_id, ${sql(revisionColumns[report.type])}, kind, location, client_version)
    VALUES (${report.id}, ${report.pathId}, ${report.revisionId}, 'wrong_answer', 'quiz', 'test')`
  yield* sql`INSERT INTO work_sources (item_id, type, source_id, path_id)
    VALUES (${report.itemId}, 'question_report', ${report.id}, ${report.pathId})`
})

export const insertAppReportSource = Effect.fnUntraced(function* (itemId: Uuid, sourceId: Uuid) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO work_sources (item_id, type, source_id)
    VALUES (${itemId}, 'app_report', ${sourceId})`
})

export const withdrawOralRevision = Effect.fnUntraced(function* (revisionId: Uuid) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`UPDATE oral_revisions SET withdrawn_at = now(), withdrawal_reason = 'test'
    WHERE id = ${revisionId}`
})

export const setCurrentOralRevision = Effect.fnUntraced(function* (
  questionId: Uuid,
  revisionId: Uuid,
) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`UPDATE oral_questions SET current_revision_id = ${revisionId}
    WHERE id = ${questionId}`
})

export const withdrawCheckRevision = Effect.fnUntraced(function* (revisionId: Uuid) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`UPDATE oral_knowledge_check_revisions
    SET withdrawn_at = now(), withdrawal_reason = 'test'
    WHERE id = ${revisionId}`
})

export const verifyWrittenRevision = Effect.fnUntraced(function* (
  revisionId: Uuid,
  verifierId: UserId,
  reasoning: string,
) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`UPDATE question_revisions
    SET verified_at = now(), verified_by = ${verifierId}, verification_reasoning = ${reasoning}
    WHERE id = ${revisionId}`
})

export const insertAnswerStatistics = Effect.fnUntraced(function* (statistics: {
  readonly revisionId: Uuid
  readonly assistance: 'none' | 'note'
  readonly answers: number
  readonly correct: number
}) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO written_question_statistics
      (question_revision_id, mode, assistance, study_day, answer_count, correct_count)
    VALUES (${statistics.revisionId}, 'study', ${statistics.assistance}, now(),
      ${statistics.answers}, ${statistics.correct})`
})

export const insertOptionStatistics = Effect.fnUntraced(function* (statistics: {
  readonly revisionId: Uuid
  readonly answerId: QuestionAnswerId
  readonly assistance: 'none' | 'note'
  readonly selections: number
}) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO written_answer_option_statistics
      (question_revision_id, question_answer_id, mode, assistance, study_day, selection_count)
    VALUES (${statistics.revisionId}, ${statistics.answerId}, 'study', ${statistics.assistance},
      now(), ${statistics.selections})`
})

export const insertSelfAssessments = Effect.fnUntraced(function* (
  revisionId: Uuid,
  selfAssessment: 'hard' | 'medium' | 'easy',
  count: number,
) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO oral_self_assessment_statistics
      (oral_revision_id, study_day, self_assessment, assessment_count)
    VALUES (${revisionId}, now(), ${selfAssessment}, ${count})`
})

export const verifyReferences = Effect.fnUntraced(function* (
  revisionId: Uuid,
  editionId: Uuid,
  reasoning: string,
) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`UPDATE question_references
    SET verified_edition_id = ${editionId}, verification_reasoning = ${reasoning}
    WHERE written_revision_id = ${revisionId}`
})

export const insertReordering = Effect.fnUntraced(function* (questionId: Uuid, actorId: UserId) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO oral_question_structure_changes
      (question_id, actor_id, changed_at, kind, previous_position, position)
    VALUES (${questionId}, ${actorId}, now(), 'reordered', 2, 1)`
})

export const insertCheckDraft = Effect.fnUntraced(function* (
  publishedRevisionId: Uuid,
  draftId: Uuid,
  prompt: string,
) {
  const sql = yield* SqlClient.SqlClient

  yield* sql`INSERT INTO oral_knowledge_check_revisions
      (id, knowledge_check_id, question_id, oral_revision_id, format, prompt, explanation)
    SELECT ${draftId}, knowledge_check_id, question_id, oral_revision_id, format, ${prompt},
      explanation
    FROM oral_knowledge_check_revisions
    WHERE id = ${publishedRevisionId}`
})

export const publishCheckRevision = Effect.fnUntraced(function* (
  publishedRevisionId: Uuid,
  revisionId: Uuid,
  prompt: string,
) {
  const sql = yield* SqlClient.SqlClient

  yield* insertCheckDraft(publishedRevisionId, revisionId, prompt)
  yield* sql`INSERT INTO oral_knowledge_check_options
      (knowledge_check_revision_id, option_position, text, is_correct)
    SELECT ${revisionId}, option_position, text, is_correct
    FROM oral_knowledge_check_options
    WHERE knowledge_check_revision_id = ${publishedRevisionId}`
  yield* sql`UPDATE oral_knowledge_check_revisions
    SET published_at = clock_timestamp()
    WHERE id = ${revisionId}`
})

export const linkCandidateEvidence = Effect.fnUntraced(function* (
  questionId: Uuid,
  revisionId: Uuid,
) {
  const sql = yield* SqlClient.SqlClient
  yield* sql`
    WITH batch AS (
      INSERT INTO candidate_batches (origin, label) VALUES ('manual','Synthetic reports') RETURNING id
    ), candidates AS (
      INSERT INTO question_candidates (batch_id,origin,kind,question,metadata,status)
      SELECT batch.id, 'manual','oral','Question?', jsonb_build_object('statistics', jsonb_build_object(
        'independentReports', evidence.count, 'occurrences', 50, 'reportsByYear', '{"2025":10}'::jsonb,
        'reportedRegions','["Opolska"]'::jsonb,'reportedSessions','["Spring"]'::jsonb,'lastSeenAt','2025-01-01'
      )), evidence.status
      FROM batch CROSS JOIN (VALUES (3,'duplicate'),(4,'converted'),(9,'needs_review')) AS evidence(count,status)
      RETURNING id,status
    )
    INSERT INTO candidate_links (candidate_id,target_type,target_id)
    SELECT id, CASE WHEN status = 'converted' THEN 'draft' ELSE 'question' END,
      CASE WHEN status = 'converted' THEN ${revisionId}::uuid ELSE ${questionId}::uuid END
    FROM candidates
  `
})
