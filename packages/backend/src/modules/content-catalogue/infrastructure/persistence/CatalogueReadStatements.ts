import { Uuid } from '@inzpro/domain/common/id'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  draftQuestionFilter,
  noQuestionDraft,
  publishedQuestionState,
  unpublishedQuestionState,
  unverifiedQuestionDraft,
  verifiedQuestionDraft,
  verifiedQuestionFilter,
  withOpenWorkItems,
  withdrawnQuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import {
  approvedCandidateEvidence as evidence,
  confirmedExamReports as examReports,
} from '~backend/database/tables/editorial-work.js'
import { workItems, workSources, workTargets } from '~backend/database/tables/editorial-work.js'
import { users } from '~backend/database/tables/identity.js'
import {
  editorialRevisions,
  oralKnowledgeCheckRevisions,
  oralKnowledgeChecks,
  oralQuestions,
  oralRevisions,
  pathOralQuestions,
  questionReferences,
} from '~backend/database/tables/learning-content.js'
import {
  qualificationKinds,
  qualificationPaths,
  qualificationScopes,
  specializations,
} from '~backend/database/tables/qualifications.js'
import { documentEditions, referenceDocuments } from '~backend/database/tables/sources.js'
import { questionReports } from '~backend/database/tables/submissions.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import type { QuestionStateCatalogueFilter } from '../../application/ports/CatalogueReader.js'
import { type ContentPath, RevisionReference } from '../../domain/CatalogueModel.js'

export const pathRowFields = {
  id: QualificationPathId,
  name: Schema.NonEmptyString,
  specializationCode: SpecializationCode,
  specializationName: Schema.NonEmptyString,
  specializationDescription: Schema.NullOr(Schema.NonEmptyString),
  kindCode: QualificationKindCode,
  kindName: Schema.NonEmptyString,
  scopeCode: QualificationScopeCode,
  scopeName: Schema.NonEmptyString,
}

export const PathRow = Schema.Struct(pathRowFields)

export const toContentPath = (row: typeof PathRow.Type): ContentPath => ({
  id: row.id,
  name: row.name,
  specialization: {
    code: row.specializationCode,
    name: row.specializationName,
    description: row.specializationDescription,
  },
  kind: { code: row.kindCode, name: row.kindName },
  scope: { code: row.scopeCode, name: row.scopeName },
})

export const AssignmentRow = Schema.Struct({
  ...pathRowFields,
  assigned: Schema.Boolean,
})

export const contentPaths = qualificationPaths.as('p')

export const revisionAuthors = users.as('u')

export const reapprovalChecks = oralKnowledgeChecks.as('k')

export const reapprovalCheckRevisions = oralKnowledgeCheckRevisions.as('current')

export const reapprovalQuestions = oralQuestions.as('q')

const basisRevisions = oralRevisions.as('basis')

const currentOralRevisions = oralRevisions.as('oral')

const pathSpecializations = specializations.as('sp')

const pathKinds = qualificationKinds.as('qk')

const pathScopes = qualificationScopes.as('qs')

const sources = workSources.as('s')

const reports = questionReports.as('report')

const editorial = editorialRevisions.as('e')

const items = workItems.as('w')

const references = questionReferences.as('f')

export const CitationFilter = Schema.Struct({
  documentId: ReferenceDocumentId,
  address: Schema.optional(DocumentSectionAddress),
})

const documents = referenceDocuments.as('d')

const latestEditions = documentEditions.as('latest')

const checkedEditions = documentEditions.as('checked')

const linkedItem = Table.select(
  items.pick('id', 'kind', 'title', 'status', 'priority', 'createdAt'),
)

const LinkedWorkFilter = Schema.Struct({
  kind: QuestionContentRevisionKind,
  questionId: Uuid,
})

type Publication = {
  readonly publishedAt: Table.Column
  readonly withdrawnAt: Table.Column
}

type Draft = {
  readonly id: Table.Column
  readonly verifiedAt: Table.Column
}

type SummarizedRevision = Publication & {
  readonly id: Table.Column
  readonly changeKind: Table.Column
  readonly origin: Table.Column
  readonly createdAt: Table.Column
}

type RevisedQuestion = {
  readonly currentRevisionId: Table.Column
}

type NamedChoice = {
  readonly name: Table.Column
  readonly id: Table.Column
}

export const catalogueFragments = (sql: SqlClient.SqlClient) => {
  const linkedWork = (kind: QuestionContentRevisionKind) => sql`(
    SELECT ${workTargets.itemId}, ${workTargets.targetId} AS question_id
    FROM ${workTargets}
    WHERE ${workTargets.type} = ${kind}
    UNION
    SELECT ${sources.itemId}, ${editorial.questionId}
    FROM ${sources}
    JOIN ${reports} ON ${reports.id} = ${sources.sourceId}
      AND ${sources.type} = 'question_report'
    JOIN ${editorial} ON ${editorial.revisionId} = ${reports.targetRevisionId}
    WHERE ${editorial.type} = ${kind}
  )`

  const state = ({ publishedAt, withdrawnAt }: Publication) => sql`CASE
    WHEN ${publishedAt} IS NULL THEN ${unpublishedQuestionState}
    WHEN ${withdrawnAt} IS NOT NULL THEN ${withdrawnQuestionState}
    ELSE ${publishedQuestionState}
  END`

  const draftState = ({ id, verifiedAt }: Draft) => sql`CASE
    WHEN ${id} IS NULL THEN ${noQuestionDraft}
    WHEN ${verifiedAt} IS NULL THEN ${unverifiedQuestionDraft}
    ELSE ${verifiedQuestionDraft}
  END`

  const openWorkItemConditions = (openWorkItems: QuestionStateCatalogueFilter['openWorkItems']) => {
    if (!openWorkItems) {
      return []
    }

    return openWorkItems === withOpenWorkItems
      ? [sql`open_work_item_count > 0`]
      : [sql`open_work_item_count = 0`]
  }

  const questionStateConditions = (
    filter: Pick<QuestionStateCatalogueFilter, 'state' | 'openWorkItems'>,
  ) => {
    const conditions: Array<Statement.Fragment> = []

    if (filter.state === draftQuestionFilter) {
      conditions.push(sql`draft_state <> ${noQuestionDraft}`)
    } else if (filter.state === verifiedQuestionFilter) {
      conditions.push(sql`draft_state = ${verifiedQuestionDraft}`)
    } else if (filter.state) {
      conditions.push(sql`state = ${filter.state}`)
    }

    return [...conditions, ...openWorkItemConditions(filter.openWorkItems)]
  }

  const onOralPathConditions = (pathId: typeof QualificationPathId.Encoded | undefined) => {
    const onPath = pathOralQuestions.as('pq')

    return pathId
      ? [
          sql`EXISTS (
            SELECT 1
            FROM ${onPath}
            WHERE ${onPath.questionId} = catalogue.question_id
              AND ${onPath.qualificationPathId} = ${pathId}
          )`,
        ]
      : []
  }

  const cites = (
    citation: typeof CitationFilter.Encoded,
    revisionColumn: Table.Column,
    searchedRevisionIds: Statement.Fragment,
  ) => {
    const unit = citation.address
      ? sql`(
          ${references.address} = ${citation.address}
          OR starts_with(${references.address}, ${`${citation.address}/`})
        )`
      : sql`true`

    return sql`EXISTS (
      SELECT 1
      FROM ${references}
      WHERE ${references.documentId} = ${citation.documentId}
        AND ${unit}
        AND ${revisionColumn} IN (${searchedRevisionIds})
    )`
  }

  const matchingChoice = (
    { name, id }: NamedChoice,
    filter: {
      readonly search?: string | undefined
      readonly id?: string | undefined
    },
  ) => {
    const search = filter.search?.trim()

    return sql.and([
      search ? sql`strpos(lower(${name}), lower(${search})) > 0` : sql`true`,
      filter.id ? sql`${id} = ${filter.id}` : sql`true`,
    ])
  }

  const knowledgeCheckReapprovalSource = sql`
    ${reapprovalChecks}
    JOIN ${reapprovalCheckRevisions}
      ON ${reapprovalCheckRevisions.id} = ${reapprovalChecks.currentRevisionId}
    JOIN ${basisRevisions} ON ${basisRevisions.id} = ${reapprovalCheckRevisions.oralRevisionId}
    JOIN ${reapprovalQuestions} ON ${reapprovalQuestions.id} = ${reapprovalChecks.questionId}
    JOIN ${currentOralRevisions}
      ON ${currentOralRevisions.id} = ${reapprovalQuestions.currentRevisionId}
  `

  const knowledgeCheckNeedsReapproval = sql`(
    ${reapprovalCheckRevisions.publishedAt} IS NOT NULL
    AND ${reapprovalCheckRevisions.withdrawnAt} IS NULL
    AND ${currentOralRevisions.publishedAt} IS NOT NULL
    AND ${currentOralRevisions.withdrawnAt} IS NULL
    AND ${basisRevisions.substantiveRevisionId} <> ${currentOralRevisions.substantiveRevisionId}
  ) IS TRUE`

  const revisionSummary = (revisions: SummarizedRevision, questions: RevisedQuestion) => sql`
    ${revisions.id} AS revision_id,
    ${revisions.changeKind},
    ${revisions.origin},
    ${revisionAuthors.name} AS author_name,
    ${revisions.createdAt},
    ${revisions.publishedAt},
    ${revisions.withdrawnAt},
    (
      ${revisions.publishedAt} IS NOT NULL
      AND ${questions.currentRevisionId} = ${revisions.id}
    ) IS TRUE AS is_current
  `

  const pathColumns = sql`
    ${contentPaths.id},
    ${contentPaths.name},
    ${pathSpecializations.code} AS specialization_code,
    ${pathSpecializations.name} AS specialization_name,
    ${pathSpecializations.description} AS specialization_description,
    ${pathKinds.code} AS kind_code,
    ${pathKinds.name} AS kind_name,
    ${pathScopes.code} AS scope_code,
    ${pathScopes.name} AS scope_name
  `

  const pathSource = sql`
    ${contentPaths}
    JOIN ${pathSpecializations} ON ${pathSpecializations.id} = ${contentPaths.specializationId}
    JOIN ${pathKinds} ON ${pathKinds.id} = ${contentPaths.qualificationKindId}
    JOIN ${pathScopes} ON ${pathScopes.id} = ${contentPaths.qualificationScopeId}
  `

  return {
    linkedWork,
    state,
    draftState,
    openWorkItemConditions,
    questionStateConditions,
    onOralPathConditions,
    cites,
    matchingChoice,
    knowledgeCheckReapprovalSource,
    knowledgeCheckNeedsReapproval,
    revisionSummary,
    pathColumns,
    pathSource,
  }
}

export const makeCatalogueStatements = (sql: SqlClient.SqlClient) => {
  const { linkedWork } = catalogueFragments(sql)

  const reportCounts = Table.select({
    historical: Table.expression(Schema.Int)`COALESCE(MAX(baseline), 0)::float8`,
    confirmed: Table.expression(
      Schema.Int,
    )`COUNT(DISTINCT ${examReports.reportId}) FILTER (WHERE ${examReports.sourceKind} = 'recollection')::int`,
    official: Table.expression(
      Schema.Int,
    )`COUNT(DISTINCT ${examReports.reportId}) FILTER (WHERE ${examReports.sourceKind} = 'official')::int`,
  })

  const referencesBy = (revisionColumn: Table.Column) =>
    SqlSchema.findAll({
      Request: Uuid,
      Result: RevisionReference,
      execute: revisionId => sql`
        SELECT
          ${references.position},
          ${documents.id} AS document_id,
          ${documents.abbreviation} AS document_abbreviation,
          ${documents.title} AS document_title,
          ${references.address},
          ${references.pdfPage} AS page,
          ${references.kind},
          ${references.isCritical},
          ${latestEditions.id} AS current_edition_id,
          ${latestEditions.label} AS current_edition_label,
          ${checkedEditions.id} AS verified_edition_id,
          ${checkedEditions.label} AS verified_edition_label,
          ${references.verificationReasoning}
        FROM ${references}
        JOIN ${documents} ON ${documents.id} = ${references.documentId}
        LEFT JOIN ${latestEditions} ON ${latestEditions.id} = ${documents.currentEditionId}
          AND ${latestEditions.publishedAt} IS NOT NULL
        LEFT JOIN ${checkedEditions}
          ON ${checkedEditions.id} = ${references.verifiedEditionId}
        WHERE ${revisionColumn} = ${revisionId}
        ORDER BY ${references.position}
      `,
    })

  const linkedTo = ({ kind, questionId }: typeof LinkedWorkFilter.Encoded) => sql`
    FROM ${items}
    WHERE ${items.id} IN (
      SELECT linked.item_id
      FROM ${linkedWork(kind)} AS linked
      WHERE linked.question_id = ${questionId}
    )
  `

  return {
    findReports: SqlSchema.findOne({
      Request: Uuid,
      Result: reportCounts.Result,
      execute: questionId => sql`
        SELECT ${reportCounts.columns}
        FROM (
          SELECT MAX(${evidence.independentReports}) AS baseline
          FROM ${evidence}
          WHERE ${evidence.questionId} = ${questionId}
        ) history
        LEFT JOIN ${examReports} ON ${examReports.questionId} = ${questionId}
      `,
    }),
    findWrittenRevisionReferences: referencesBy(references.writtenRevisionId),
    findOralRevisionReferences: referencesBy(references.oralRevisionId),
    paginateWorkItems: offsetQuery(sql, {
      Request: LinkedWorkFilter,
      Result: linkedItem.Result,
      sort: {
        columns: { createdAt: items.createdAt },
        defaultColumn: 'createdAt',
        uniqueColumn: items.id,
        defaultDirection: descendingSort,
      },
      rows: filter => sql`
        SELECT ${linkedItem.columns}
        ${linkedTo(filter)}
      `,
    }),
  }
}
