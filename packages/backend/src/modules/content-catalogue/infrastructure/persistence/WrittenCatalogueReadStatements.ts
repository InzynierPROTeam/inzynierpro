import { descendingSort } from '@inzpro/domain/common/pagination'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  OpenWorkItemFilter,
  questionBodyColumn,
  questionDocumentColumn,
  QuestionStateFilter,
  questionUpdatedAtColumn,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { workItems } from '~backend/database/tables/editorial-work.js'
import { users } from '~backend/database/tables/identity.js'
import {
  pathQuestions,
  questionAnswers,
  questionRevisions,
  writtenQuestionPathChanges,
  writtenQuestions,
  questionReferences,
} from '~backend/database/tables/learning-content.js'
import { pathDocuments, referenceDocuments } from '~backend/database/tables/sources.js'
import {
  writtenAnswerOptionStatistics,
  writtenQuestionStatistics,
} from '~backend/database/tables/written-study.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'

import {
  WrittenPathChangeEntry,
  WrittenQuestionHead,
  WrittenQuestionSummary,
  WrittenRevisionAnswer,
  WrittenRevisionHead,
  WrittenRevisionSummary,
} from '../../domain/WrittenCatalogueModel.js'
import {
  AssignmentRow,
  catalogueFragments,
  CitationFilter,
  contentPaths,
  revisionAuthors,
} from './CatalogueReadStatements.js'

const references = questionReferences.as('f')

const questions = writtenQuestions.as('q')

const documents = referenceDocuments.as('d')

const currentRevisions = questionRevisions.as('current')

const draftRevisions = questionRevisions.as('draft')

const revisions = questionRevisions.as('r')

const onPath = pathQuestions.as('pq')

const onPathDocuments = pathDocuments.as('pd')

const items = workItems.as('w')

const revisionStatistics = writtenQuestionStatistics.as('qs')

const optionStatistics = writtenAnswerOptionStatistics.as('os')

const answers = questionAnswers.as('a')

const changes = writtenQuestionPathChanges.as('c')

const QuestionFilter = Schema.Struct({
  search: Schema.optional(Schema.String),
  documentId: Schema.optional(ReferenceDocumentId),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(QuestionStateFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
  citation: Schema.optional(CitationFilter),
})

export const makeWrittenCatalogueStatements = (sql: SqlClient.SqlClient) => {
  const {
    linkedWork,
    cites,
    state,
    draftState,
    questionStateConditions,
    revisionSummary,
    pathColumns,
    pathSource,
  } = catalogueFragments(sql)

  const catalogue = sql`(
    SELECT
      ${questions.id} AS question_id,
      ${questions.documentId},
      ${documents.abbreviation} AS document_abbreviation,
      ${currentRevisions.body},
      ${state(currentRevisions)} AS state,
      ${draftState(draftRevisions)} AS draft_state,
      (
        SELECT count(*)::int
        FROM ${onPath}
        WHERE ${onPath.questionId} = ${questions.id}
      ) AS path_count,
      (
        SELECT count(*)::int
        FROM ${linkedWork(writtenQuestionRevision)} AS linked
        JOIN ${items} ON ${items.id} = linked.item_id
        WHERE linked.question_id = ${questions.id}
          AND ${items.status} IN ('open', 'in_progress')
      ) AS open_work_item_count,
      greatest(
        ${questions.updatedAt},
        (
          SELECT max(${revisions.updatedAt})
          FROM ${revisions}
          WHERE ${revisions.questionId} = ${questions.id}
        )
      ) AS updated_at
    FROM ${questions}
    JOIN ${documents} ON ${documents.id} = ${questions.documentId}
    JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
    LEFT JOIN ${draftRevisions} ON ${draftRevisions.questionId} = ${questions.id}
      AND ${draftRevisions.publishedAt} IS NULL
  ) AS catalogue`

  const searchedRevisionIds = sql`
    SELECT ${revisions.id}
    FROM ${revisions}
    JOIN ${questions} ON ${questions.id} = ${revisions.questionId}
    WHERE ${revisions.questionId} = catalogue.question_id
      AND (
        ${revisions.publishedAt} IS NULL
        OR ${revisions.id} = ${questions.currentRevisionId}
      )
  `

  const catalogueConditions = (filter: typeof QuestionFilter.Encoded) => {
    const conditions: Array<Statement.Fragment> = [sql`true`]
    const search = filter.search?.trim()

    if (filter.documentId) {
      conditions.push(sql`document_id = ${filter.documentId}`)
    }

    if (filter.pathId) {
      conditions.push(sql`EXISTS (
        SELECT 1
        FROM ${onPath}
        WHERE ${onPath.questionId} = catalogue.question_id
          AND ${onPath.qualificationPathId} = ${filter.pathId}
      )`)
    }

    if (filter.citation) {
      conditions.push(cites(filter.citation, references.writtenRevisionId, searchedRevisionIds))
    }

    conditions.push(...questionStateConditions(filter))

    if (search) {
      conditions.push(
        sql`(
          hit.owner_id IS NOT NULL
          OR question_id::text = lower(${search})
        )`,
      )
    }

    return sql.and(conditions)
  }

  const revisionSource = sql`
    ${revisions}
    JOIN ${questions} ON ${questions.id} = ${revisions.questionId}
    LEFT JOIN ${revisionAuthors} ON ${revisionAuthors.id} = ${revisions.authorId}
  `

  return {
    paginateQuestions: offsetQuery(sql, {
      Request: QuestionFilter,
      Result: WrittenQuestionSummary,
      sort: {
        columns: {
          [questionUpdatedAtColumn]: sql`updated_at`,
          [questionBodyColumn]: sql`body`,
          [questionDocumentColumn]: sql`document_abbreviation`,
        },
        defaultColumn: questionUpdatedAtColumn,
        uniqueColumn: sql`question_id`,
        defaultDirection: descendingSort,
      },
      rows: filter => sql`
        SELECT catalogue.* ${filter.search?.trim() ? sql`, coalesce(hit.snippet, '') AS snippet, coalesce(hit.approximate,false) AS approximate` : sql``}
        FROM ${catalogue}
        ${filter.search?.trim() ? sql`LEFT JOIN search_material(${filter.search.trim()}, true, 'written', NULL, ${filter.documentId ?? null}, ${filter.state ?? null}, ${filter.pathId ?? null}) hit ON hit.owner_id = catalogue.question_id` : sql``}
        WHERE ${catalogueConditions(filter)}
      `,
    }),
    paginateRevisions: offsetQuery(sql, {
      Request: WrittenQuestionId,
      Result: WrittenRevisionSummary,
      sort: {
        columns: { createdAt: revisions.createdAt },
        defaultColumn: 'createdAt',
        uniqueColumn: revisions.id,
        defaultDirection: descendingSort,
      },
      rows: questionId => sql`
        SELECT ${revisionSummary(revisions, questions)}
        FROM ${revisionSource}
        WHERE ${revisions.questionId} = ${questionId}
      `,
    }),
    paginatePathChanges: offsetQuery(sql, {
      Request: WrittenQuestionId,
      Result: WrittenPathChangeEntry,
      sort: {
        columns: { changedAt: changes.changedAt },
        defaultColumn: 'changedAt',
        uniqueColumn: changes.id,
        defaultDirection: descendingSort,
      },
      rows: questionId => sql`
        SELECT
          ${changes.id},
          ${contentPaths.name} AS path_name,
          ${changes.change},
          ${revisionAuthors.name} AS actor_name,
          ${changes.changedAt}
        FROM ${changes}
        JOIN ${contentPaths} ON ${contentPaths.id} = ${changes.qualificationPathId}
        LEFT JOIN ${revisionAuthors} ON ${revisionAuthors.id} = ${changes.actorId}
        WHERE ${changes.questionId} = ${questionId}
      `,
    }),
    findQuestion: SqlSchema.findOneOption({
      Request: WrittenQuestionId,
      Result: WrittenQuestionHead,
      execute: questionId => sql`
        SELECT
          ${documents.id} AS document_id,
          ${documents.abbreviation} AS document_abbreviation,
          ${documents.title} AS document_title,
          ${state(currentRevisions)} AS state,
          CASE
            WHEN ${currentRevisions.publishedAt} IS NOT NULL THEN ${currentRevisions.id}
          END AS published_revision_id,
          ${draftRevisions.id} AS draft_revision_id,
          ${draftRevisions.draftVersion}
        FROM ${questions}
        JOIN ${documents} ON ${documents.id} = ${questions.documentId}
        JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
        LEFT JOIN ${draftRevisions} ON ${draftRevisions.questionId} = ${questions.id}
          AND ${draftRevisions.publishedAt} IS NULL
        WHERE ${questions.id} = ${questionId}
        LIMIT 1
      `,
    }),
    findAssignments: SqlSchema.findAll({
      Request: Schema.Struct({
        questionId: WrittenQuestionId,
        documentId: ReferenceDocumentId,
      }),
      Result: AssignmentRow,
      execute: ({ questionId, documentId }) => sql`
        SELECT ${pathColumns}, ${onPath.questionId} IS NOT NULL AS assigned
        FROM ${pathSource}
        JOIN ${onPathDocuments}
          ON ${onPathDocuments.qualificationPathId} = ${contentPaths.id}
        LEFT JOIN ${onPath} ON ${onPath.qualificationPathId} = ${contentPaths.id}
          AND ${onPath.questionId} = ${questionId}
        WHERE ${onPathDocuments.documentId} = ${documentId}
        ORDER BY ${contentPaths.name}, ${contentPaths.id}
      `,
    }),
    findRevision: SqlSchema.findOneOption({
      Request: Schema.Struct({
        questionId: WrittenQuestionId,
        revisionId: QuestionRevisionId,
      }),
      Result: WrittenRevisionHead,
      execute: ({ questionId, revisionId }) => sql`
        SELECT
          ${revisionSummary(revisions, questions)},
          ${revisions.draftVersion} AS version,
          ${revisions.body},
          ${revisions.explanation}, ${revisions.classification},
          ${revisions.withdrawalReason},
          ${revisions.review}, ${revisions.reviewBlocker} AS blocker, ${revisions.verifiedAt},
          (
            SELECT ${users.name}
            FROM ${users}
            WHERE ${users.id} = ${revisions.verifiedBy}
          ) AS verifier_name,
          ${revisions.verificationReasoning} AS expert_reasoning,
          (
            SELECT coalesce(sum(${revisionStatistics.answerCount}), 0)::int
            FROM ${revisionStatistics}
            WHERE ${revisionStatistics.questionRevisionId} = ${revisions.id}
          ) AS answer_count,
          (
            SELECT coalesce(sum(${revisionStatistics.correctCount}), 0)::int
            FROM ${revisionStatistics}
            WHERE ${revisionStatistics.questionRevisionId} = ${revisions.id}
          ) AS correct_count
        FROM ${revisionSource}
        WHERE ${revisions.questionId} = ${questionId}
          AND ${revisions.id} = ${revisionId}
        LIMIT 1
      `,
    }),
    findRevisionAnswers: SqlSchema.findAll({
      Request: QuestionRevisionId,
      Result: WrittenRevisionAnswer,
      execute: revisionId => sql`
        SELECT
          ${answers.id},
          ${answers.text},
          ${answers.isCorrect},
          (
            SELECT coalesce(sum(${optionStatistics.selectionCount}), 0)::int
            FROM ${optionStatistics}
            WHERE ${optionStatistics.questionRevisionId} = ${answers.questionRevisionId}
              AND ${optionStatistics.questionAnswerId} = ${answers.id}
          ) AS selection_count
        FROM ${answers}
        WHERE ${answers.questionRevisionId} = ${revisionId}
        ORDER BY ${answers.createdAt}, ${answers.id}
      `,
    }),
  }
}
