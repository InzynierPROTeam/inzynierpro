import { descendingSort } from '@inzpro/domain/common/pagination'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  OpenWorkItemFilter,
  QuestionStateFilter,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { workItems } from '~backend/database/tables/editorial-work.js'
import { users } from '~backend/database/tables/identity.js'
import {
  oralQuestionCategories,
  oralQuestionRegionalLinks,
  oralQuestionStructureChanges,
  oralQuestions,
  oralRevisions,
  pathOralCategories,
  pathOralQuestions,
  questionReferences,
} from '~backend/database/tables/learning-content.js'
import { oralSelfAssessmentStatistics } from '~backend/database/tables/oral-study.js'
import { districtChambers } from '~backend/database/tables/qualifications.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import {
  OralCatalogueCategory,
  OralQuestionHead,
  OralQuestionSummary,
  OralRevisionHead,
  OralRevisionSummary,
  OralStructureChange,
} from '../../domain/OralCatalogueModel.js'
import {
  AssignmentRow,
  catalogueFragments,
  CitationFilter,
  contentPaths,
  pathRowFields,
  reapprovalChecks,
  revisionAuthors,
} from './CatalogueReadStatements.js'

const references = questionReferences.as('f')

const questions = oralQuestions.as('q')

const categories = oralQuestionCategories.as('c')

const currentRevisions = oralRevisions.as('current')

const draftRevisions = oralRevisions.as('draft')

const revisions = oralRevisions.as('r')

const onPath = pathOralQuestions.as('pq')

const pathCategories = pathOralCategories.as('pc')

const items = workItems.as('w')

const changes = oralQuestionStructureChanges.as('sc')

const chambers = districtChambers.as('d')

const regionalLinks = oralQuestionRegionalLinks.as('l')

const chamberChoice = Table.select(chambers.pick('id', 'name'))

const regionalLink = Table.select({
  ...regionalLinks.pick('id', 'districtChamberId'),
  chamberName: chambers.name,
  recalledSetId: regionalLinks.recalledQuestionSetId,
  sourceKind: regionalLinks.sourceKind,
})

const CategoryPathRow = Schema.Struct({
  ...pathRowFields,
  categoryId: OralQuestionCategoryId,
})

const QuestionFilter = Schema.Struct({
  search: Schema.optional(Schema.String),
  categoryId: Schema.optional(OralQuestionCategoryId),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(QuestionStateFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
  citation: Schema.optional(CitationFilter),
})

const ChamberFilter = Schema.Struct({
  search: Schema.optional(Schema.String),
  id: Schema.optional(DistrictChamberId),
})

const CategoryFilter = Schema.Struct({
  search: Schema.optional(Schema.String),
  id: Schema.optional(OralQuestionCategoryId),
})

export const makeOralCatalogueStatements = (sql: SqlClient.SqlClient) => {
  const {
    linkedWork,
    cites,
    state,
    draftState,
    questionStateConditions,
    onOralPathConditions,
    matchingChoice,
    knowledgeCheckReapprovalSource,
    knowledgeCheckNeedsReapproval,
    revisionSummary,
    pathColumns,
    pathSource,
  } = catalogueFragments(sql)

  const catalogue = sql`(
    SELECT
      ${questions.id} AS question_id,
      ${questions.categoryId},
      ${categories.name} AS category_name,
      ${questions.categoryPosition} AS position,
      lag(${questions.id}) OVER (
        PARTITION BY ${questions.categoryId}
        ORDER BY ${questions.categoryPosition}
      ) AS previous_question_id,
      lead(${questions.id}) OVER (
        PARTITION BY ${questions.categoryId}
        ORDER BY ${questions.categoryPosition}
      ) AS next_question_id,
      ${currentRevisions.bodyText} AS body,
      ${state(currentRevisions)} AS state,
      ${draftState(draftRevisions)} AS draft_state,
      (
        SELECT count(*)::int
        FROM ${onPath}
        WHERE ${onPath.questionId} = ${questions.id}
      ) AS path_count,
      (
        SELECT count(*)::int
        FROM ${linkedWork(oralQuestionRevision)} AS linked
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
    JOIN ${categories} ON ${categories.id} = ${questions.categoryId}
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
    const search = filter.search?.trim()

    return sql.and([
      sql`true`,
      ...questionStateConditions(filter),
      ...(filter.categoryId ? [sql`category_id = ${filter.categoryId}`] : []),
      ...onOralPathConditions(filter.pathId),
      ...(filter.citation
        ? [cites(filter.citation, references.oralRevisionId, searchedRevisionIds)]
        : []),
      ...(search
        ? [
            sql`(
              hit.owner_id IS NOT NULL
              OR question_id::text = lower(${search})
            )`,
          ]
        : []),
    ])
  }

  const revisionSource = sql`
    ${revisions}
    JOIN ${questions} ON ${questions.id} = ${revisions.questionId}
    LEFT JOIN ${revisionAuthors} ON ${revisionAuthors.id} = ${revisions.authorId}
  `

  return {
    paginateQuestions: offsetQuery(sql, {
      Request: QuestionFilter,
      Result: OralQuestionSummary,
      sort: {
        columns: { updatedAt: sql`updated_at`, position: sql`position` },
        defaultColumn: 'updatedAt',
        defaultDirection: descendingSort,
        uniqueColumn: sql`question_id`,
      },
      rows: filter => sql`
        SELECT catalogue.* ${filter.search?.trim() ? sql`, coalesce(hit.snippet, '') AS snippet, coalesce(hit.approximate,false) AS approximate` : sql``}
        FROM ${catalogue}
        ${filter.search?.trim() ? sql`LEFT JOIN search_material(${filter.search.trim()}, true, 'oral', NULL, NULL, ${filter.state ?? null}, ${filter.pathId ?? null}) hit ON hit.owner_id = catalogue.question_id` : sql``}
        WHERE ${catalogueConditions(filter)}
      `,
    }),
    paginateRevisions: offsetQuery(sql, {
      Request: OralQuestionId,
      Result: OralRevisionSummary,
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
    paginateStructureChanges: offsetQuery(sql, {
      Request: OralQuestionId,
      Result: OralStructureChange,
      sort: {
        columns: { changedAt: changes.changedAt },
        defaultColumn: 'changedAt',
        uniqueColumn: changes.id,
        defaultDirection: descendingSort,
      },
      rows: questionId => sql`
        SELECT
          ${changes.id},
          ${changes.kind},
          ${changes.label},
          ${changes.previousPosition},
          ${changes.position},
          ${changes.changedAt},
          ${revisionAuthors.name} AS actor_name
        FROM ${changes}
        LEFT JOIN ${revisionAuthors} ON ${revisionAuthors.id} = ${changes.actorId}
        WHERE ${changes.questionId} = ${questionId}
      `,
    }),
    paginateRegionalLinks: offsetQuery(sql, {
      Request: OralQuestionId,
      Result: regionalLink.Result,
      sort: {
        columns: { chamber: chambers.name },
        defaultColumn: 'chamber',
        uniqueColumn: regionalLinks.id,
      },
      rows: questionId => sql`
        SELECT ${regionalLink.columns}
        FROM ${regionalLinks}
        JOIN ${chambers} ON ${chambers.id} = ${regionalLinks.districtChamberId}
        WHERE ${regionalLinks.questionId} = ${questionId}
      `,
    }),
    paginateChambers: offsetQuery(sql, {
      Request: ChamberFilter,
      Result: chamberChoice.Result,
      sort: {
        columns: { name: chambers.name },
        defaultColumn: 'name',
        uniqueColumn: chambers.id,
      },
      rows: filter => sql`
        SELECT ${chamberChoice.columns}
        FROM ${chambers}
        WHERE ${matchingChoice(chambers, filter)}
      `,
    }),
    paginateCategories: offsetQuery(sql, {
      Request: CategoryFilter,
      Result: OralCatalogueCategory,
      sort: {
        columns: { name: categories.name },
        defaultColumn: 'name',
        uniqueColumn: categories.id,
      },
      rows: filter => sql`
        SELECT ${categories.id}, ${categories.name}
        FROM ${categories}
        WHERE ${matchingChoice(categories, filter)}
      `,
    }),
    findQuestion: SqlSchema.findOneOption({
      Request: OralQuestionId,
      Result: OralQuestionHead,
      execute: questionId => sql`
        SELECT
          ${categories.id} AS category_id,
          ${categories.name} AS category_name,
          ${questions.categoryPosition} AS position,
          ${state(currentRevisions)} AS state,
          CASE
            WHEN ${currentRevisions.publishedAt} IS NOT NULL THEN ${currentRevisions.id}
          END AS published_revision_id,
          ${draftRevisions.id} AS draft_revision_id,
          ${draftRevisions.draftVersion},
          (
            SELECT count(*)::int
            FROM ${knowledgeCheckReapprovalSource}
            WHERE ${reapprovalChecks.questionId} = ${questionId}
              AND ${knowledgeCheckNeedsReapproval}
          ) AS knowledge_checks_to_reapprove
        FROM ${questions}
        JOIN ${categories} ON ${categories.id} = ${questions.categoryId}
        JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
        LEFT JOIN ${draftRevisions} ON ${draftRevisions.questionId} = ${questions.id}
          AND ${draftRevisions.publishedAt} IS NULL
        WHERE ${questions.id} = ${questionId}
        LIMIT 1
      `,
    }),
    findAssignments: SqlSchema.findAll({
      Request: Schema.Struct({
        questionId: OralQuestionId,
        categoryId: OralQuestionCategoryId,
      }),
      Result: AssignmentRow,
      execute: ({ questionId, categoryId }) => sql`
        SELECT ${pathColumns}, ${onPath.questionId} IS NOT NULL AS assigned
        FROM ${pathSource}
        JOIN ${pathCategories} ON ${pathCategories.qualificationPathId} = ${contentPaths.id}
        LEFT JOIN ${onPath} ON ${onPath.qualificationPathId} = ${contentPaths.id}
          AND ${onPath.questionId} = ${questionId}
        WHERE ${pathCategories.categoryId} = ${categoryId}
        ORDER BY ${contentPaths.name}, ${contentPaths.id}
      `,
    }),
    findRevision: SqlSchema.findOneOption({
      Request: Schema.Struct({
        questionId: OralQuestionId,
        revisionId: OralRevisionId,
      }),
      Result: OralRevisionHead,
      execute: ({ questionId, revisionId }) => sql`
        SELECT
          ${revisionSummary(revisions, questions)},
          ${revisions.draftVersion} AS version,
          ${revisions.body},
          ${revisions.answer}, ${revisions.classification}, ${revisions.expansion},
          ${revisions.withdrawalReason},
          ${revisions.review}, ${revisions.reviewBlocker} AS blocker, ${revisions.verifiedAt},
          (
            SELECT ${users.name}
            FROM ${users}
            WHERE ${users.id} = ${revisions.verifiedBy}
          ) AS verifier_name,
          ${revisions.verificationReasoning} AS expert_reasoning,
          stats.hard_count,
          stats.medium_count,
          stats.easy_count
        FROM ${revisionSource}
        CROSS JOIN LATERAL (
          SELECT
            coalesce(
              sum(${oralSelfAssessmentStatistics.assessmentCount})
                FILTER (WHERE ${oralSelfAssessmentStatistics.selfAssessment} = 'hard'),
              0
            )::int AS hard_count,
            coalesce(
              sum(${oralSelfAssessmentStatistics.assessmentCount})
                FILTER (WHERE ${oralSelfAssessmentStatistics.selfAssessment} = 'medium'),
              0
            )::int AS medium_count,
            coalesce(
              sum(${oralSelfAssessmentStatistics.assessmentCount})
                FILTER (WHERE ${oralSelfAssessmentStatistics.selfAssessment} = 'easy'),
              0
            )::int AS easy_count
          FROM ${oralSelfAssessmentStatistics}
          WHERE ${oralSelfAssessmentStatistics.oralRevisionId} = ${revisions.id}
        ) stats
        WHERE ${revisions.questionId} = ${questionId}
          AND ${revisions.id} = ${revisionId}
        LIMIT 1
      `,
    }),
    findCategoryPaths: SqlSchema.findAll({
      Request: Schema.Array(OralQuestionCategoryId),
      Result: CategoryPathRow,
      execute: categoryIds => sql`
        SELECT ${pathCategories.categoryId}, ${pathColumns}
        FROM ${pathSource}
        JOIN ${pathCategories} ON ${pathCategories.qualificationPathId} = ${contentPaths.id}
        WHERE ${pathCategories.categoryId} IN ${sql.in(categoryIds)}
        ORDER BY ${contentPaths.name}, ${contentPaths.id}
      `,
    }),
  }
}
