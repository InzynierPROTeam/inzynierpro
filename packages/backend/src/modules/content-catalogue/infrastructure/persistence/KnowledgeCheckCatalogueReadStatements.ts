import { descendingSort } from '@inzpro/domain/common/pagination'
import {
  KnowledgeCheckStateFilter,
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
  ReapprovalFilter,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { knowledgeCheckRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  draftQuestionFilter,
  OpenWorkItemFilter,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { workItems } from '~backend/database/tables/editorial-work.js'
import {
  oralKnowledgeCheckOptions,
  oralKnowledgeCheckRevisions,
  oralKnowledgeChecks,
  oralQuestionCategories,
} from '~backend/database/tables/learning-content.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'

import {
  KnowledgeCheckHead,
  KnowledgeCheckOptionRow,
  KnowledgeCheckRevisionHead,
  KnowledgeCheckSummary,
  PublishedKnowledgeCheckRevisionHead,
} from '../../domain/KnowledgeCheckCatalogueModel.js'
import {
  catalogueFragments,
  reapprovalCheckRevisions,
  reapprovalChecks,
  reapprovalQuestions,
} from './CatalogueReadStatements.js'

const categories = oralQuestionCategories.as('c')

const revisions = oralKnowledgeCheckRevisions.as('r')

const headChecks = oralKnowledgeChecks.as('k')

const items = workItems.as('w')

const CheckKey = Schema.Struct({
  questionId: OralQuestionId,
  checkId: OralKnowledgeCheckId,
})

const CheckFilter = Schema.Struct({
  search: Schema.optional(Schema.String),
  categoryId: Schema.optional(OralQuestionCategoryId),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(KnowledgeCheckStateFilter),
  reapproval: Schema.optional(ReapprovalFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
})

export const makeKnowledgeCheckCatalogueStatements = (sql: SqlClient.SqlClient) => {
  const {
    linkedWork,
    state,
    openWorkItemConditions,
    onOralPathConditions,
    knowledgeCheckReapprovalSource,
    knowledgeCheckNeedsReapproval,
  } = catalogueFragments(sql)

  const catalogue = sql`(
    SELECT
      ${reapprovalChecks.id} AS check_id,
      ${reapprovalChecks.questionId},
      ${categories.id} AS category_id,
      ${categories.name} AS category_name,
      ${reapprovalCheckRevisions.format},
      ${reapprovalCheckRevisions.prompt},
      ${state(reapprovalCheckRevisions)} AS state,
      EXISTS (
        SELECT 1
        FROM ${revisions}
        WHERE ${revisions.knowledgeCheckId} = ${reapprovalChecks.id}
          AND ${revisions.publishedAt} IS NULL
      ) AS has_draft,
      ${knowledgeCheckNeedsReapproval} AS to_reapprove,
      (
        SELECT count(*)::int
        FROM ${linkedWork(knowledgeCheckRevision)} AS linked
        JOIN ${items} ON ${items.id} = linked.item_id
        WHERE linked.question_id = ${reapprovalChecks.id}
          AND ${items.status} IN ('open', 'in_progress')
      ) AS open_work_item_count,
      greatest(
        ${reapprovalChecks.updatedAt},
        (
          SELECT max(${revisions.updatedAt})
          FROM ${revisions}
          WHERE ${revisions.knowledgeCheckId} = ${reapprovalChecks.id}
        )
      ) AS updated_at
    FROM ${knowledgeCheckReapprovalSource}
    JOIN ${categories} ON ${categories.id} = ${reapprovalQuestions.categoryId}
  ) AS catalogue`

  const catalogueConditions = (filter: typeof CheckFilter.Encoded) => {
    const search = filter.search?.trim()

    return sql.and([
      sql`true`,
      ...(filter.state
        ? [filter.state === draftQuestionFilter ? sql`has_draft` : sql`state = ${filter.state}`]
        : []),
      ...(filter.reapproval ? [sql`to_reapprove`] : []),
      ...openWorkItemConditions(filter.openWorkItems),
      ...(filter.categoryId ? [sql`category_id = ${filter.categoryId}`] : []),
      ...onOralPathConditions(filter.pathId),
      ...(search
        ? [
            sql`(
              strpos(lower(prompt), lower(${search})) > 0
              OR check_id::text = lower(${search})
              OR question_id::text = lower(${search})
            )`,
          ]
        : []),
    ])
  }

  return {
    paginateChecks: offsetQuery(sql, {
      Request: CheckFilter,
      Result: KnowledgeCheckSummary,
      sort: {
        columns: { updatedAt: sql`updated_at` },
        defaultColumn: 'updatedAt',
        defaultDirection: descendingSort,
        uniqueColumn: sql`check_id`,
      },
      rows: filter => sql`
        SELECT *
        FROM ${catalogue}
        WHERE ${catalogueConditions(filter)}
      `,
    }),
    paginateQuestionChecks: offsetQuery(sql, {
      Request: OralQuestionId,
      Result: KnowledgeCheckHead,
      sort: {
        columns: { createdAt: reapprovalChecks.createdAt },
        defaultColumn: 'createdAt',
        uniqueColumn: reapprovalChecks.id,
      },
      rows: questionId => sql`
        SELECT ${reapprovalChecks.id} AS check_id, ${knowledgeCheckNeedsReapproval} AS to_reapprove
        FROM ${knowledgeCheckReapprovalSource}
        WHERE ${reapprovalChecks.questionId} = ${questionId}
      `,
    }),
    paginatePublishedRevisions: offsetQuery(sql, {
      Request: CheckKey,
      Result: PublishedKnowledgeCheckRevisionHead,
      sort: {
        columns: { publishedAt: revisions.publishedAt },
        defaultColumn: 'publishedAt',
        defaultDirection: descendingSort,
        uniqueColumn: revisions.id,
      },
      rows: ({ questionId, checkId }) => sql`
        SELECT
          ${revisions.id} AS revision_id,
          ${revisions.format},
          ${revisions.prompt},
          ${revisions.explanation},
          ${revisions.publishedAt},
          ${revisions.withdrawnAt},
          ${revisions.withdrawalReason}
        FROM ${revisions}
        JOIN ${headChecks} ON ${headChecks.id} = ${revisions.knowledgeCheckId}
        WHERE ${headChecks.id} = ${checkId}
          AND ${headChecks.questionId} = ${questionId}
          AND ${revisions.publishedAt} IS NOT NULL
      `,
    }),
    findCurrentAndDraftRevisions: SqlSchema.findAll({
      Request: Schema.Array(OralKnowledgeCheckId),
      Result: KnowledgeCheckRevisionHead,
      execute: checkIds => sql`
        SELECT
          ${revisions.knowledgeCheckId} AS check_id,
          ${revisions.id} AS revision_id,
          ${revisions.publishedAt} IS NOT NULL AS published,
          ${revisions.draftVersion} AS version,
          ${revisions.format},
          ${revisions.prompt},
          ${revisions.explanation},
          ${revisions.withdrawnAt},
          ${revisions.withdrawalReason}
        FROM ${revisions}
        JOIN ${headChecks} ON ${headChecks.id} = ${revisions.knowledgeCheckId}
        WHERE ${headChecks.id} IN ${sql.in(checkIds)}
          AND (
            ${revisions.publishedAt} IS NULL
            OR ${revisions.id} = ${headChecks.currentRevisionId}
          )
      `,
    }),
    findRevisionOptions: SqlSchema.findAll({
      Request: Schema.Array(OralKnowledgeCheckRevisionId),
      Result: KnowledgeCheckOptionRow,
      execute: revisionIds => sql`
        SELECT
          ${oralKnowledgeCheckOptions.knowledgeCheckRevisionId} AS revision_id,
          ${oralKnowledgeCheckOptions.id},
          ${oralKnowledgeCheckOptions.text},
          ${oralKnowledgeCheckOptions.isCorrect}
        FROM ${oralKnowledgeCheckOptions}
        WHERE ${oralKnowledgeCheckOptions.knowledgeCheckRevisionId} IN ${sql.in(revisionIds)}
        ORDER BY ${oralKnowledgeCheckOptions.optionPosition}
      `,
    }),
  }
}
