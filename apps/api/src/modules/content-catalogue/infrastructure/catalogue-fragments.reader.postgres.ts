import { descendingSort } from '@inzpro/domain/common/pagination'
import {
  type OralQuestionId,
  type OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  type QuestionContentRevisionKind,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  draftQuestionFilter,
  noQuestionDraft,
  publishedQuestionState,
  unpublishedQuestionState,
  verifiedQuestionDraft,
  verifiedQuestionFilter,
  withOpenWorkItems,
  withdrawnQuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  type QuestionRevisionId,
  type WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Effect, Schema } from 'effect'
import { SqlClient, type SqlError, type Statement } from 'effect/sql'
import { makeOffsetPaginator } from '~api/lib/offset-pagination.js'

import {
  type CataloguePageRequest,
  type QuestionStateCatalogueFilter,
} from '../application/catalogue.reader.js'
import { ContentCatalogueReadError } from '../application/errors.js'
import { type ContentPath, LinkedWorkItem, RevisionReference } from '../domain/catalogue.model.js'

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

export const AssignmentRow = Schema.Struct({ ...pathRowFields, assigned: Schema.Boolean })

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

export const toReadError = Effect.mapError(
  (cause: SqlError.SqlError | Schema.SchemaError) => new ContentCatalogueReadError({ cause }),
)

export const catalogueFragments = (sql: SqlClient.SqlClient) => {
  const linkedWork = (
    kind: QuestionContentRevisionKind,
  ) => sql`(SELECT item_id,target_id AS question_id FROM work_targets WHERE type=${kind}
 UNION SELECT s.item_id,e.question_id FROM work_sources s
 JOIN question_reports report ON report.id=s.source_id AND s.type='question_report'
 JOIN editorial_revisions e ON e.revision_id=report.target_revision_id
 WHERE e.type=${kind})`

  const state = sql`CASE WHEN current.published_at IS NULL THEN ${unpublishedQuestionState}
 WHEN current.withdrawn_at IS NOT NULL THEN ${withdrawnQuestionState}
 ELSE ${publishedQuestionState} END`

  const openWorkItemConditions = (openWorkItems: QuestionStateCatalogueFilter['openWorkItems']) => {
    if (!openWorkItems) {
      return []
    }

    return openWorkItems === withOpenWorkItems
      ? [sql`open_work_item_count>0`]
      : [sql`open_work_item_count=0`]
  }

  const questionStateConditions = (
    filter: Pick<QuestionStateCatalogueFilter, 'state' | 'openWorkItems'>,
  ) => {
    const conditions: Array<Statement.Fragment> = []

    if (filter.state === draftQuestionFilter) {
      conditions.push(sql`draft_state<>${noQuestionDraft}`)
    } else if (filter.state === verifiedQuestionFilter) {
      conditions.push(sql`draft_state=${verifiedQuestionDraft}`)
    } else if (filter.state) {
      conditions.push(sql`state=${filter.state}`)
    }

    return [...conditions, ...openWorkItemConditions(filter.openWorkItems)]
  }

  const onOralPathConditions = (pathId: QualificationPathId | undefined) =>
    pathId
      ? [
          sql`EXISTS(SELECT 1 FROM path_oral_questions pq WHERE pq.question_id=catalogue.question_id AND pq.qualification_path_id=${pathId})`,
        ]
      : []

  const paginateRevisions = makeOffsetPaginator(sql, {
    columns: { createdAt: sql`r.created_at` },
    defaultColumn: 'createdAt',
    uniqueColumn: sql`r.id`,
    defaultDirection: descendingSort,
  })

  const paginatePathChanges = makeOffsetPaginator(sql, {
    columns: { changedAt: sql`c.changed_at` },
    defaultColumn: 'changedAt',
    uniqueColumn: sql`c.id`,
    defaultDirection: descendingSort,
  })

  const paginateWorkItems = makeOffsetPaginator(sql, {
    columns: { createdAt: sql`w.created_at` },
    defaultColumn: 'createdAt',
    uniqueColumn: sql`w.id`,
    defaultDirection: descendingSort,
  })

  const knowledgeCheckReapprovalSource = sql`oral_knowledge_checks k
 JOIN oral_knowledge_check_revisions current ON current.id=k.current_revision_id
 JOIN oral_revisions basis ON basis.id=current.oral_revision_id
 JOIN oral_questions q ON q.id=k.question_id
 JOIN oral_revisions oral ON oral.id=q.current_revision_id`

  const knowledgeCheckNeedsReapproval = sql`(current.published_at IS NOT NULL AND current.withdrawn_at IS NULL AND oral.published_at IS NOT NULL AND oral.withdrawn_at IS NULL
 AND basis.substantive_revision_id<>oral.substantive_revision_id) IS TRUE`

  const revisionSummary = sql`r.id AS revision_id,r.change_kind,r.origin,u.name AS author_name,r.created_at,r.published_at,r.withdrawn_at,
 (r.published_at IS NOT NULL AND q.current_revision_id=r.id) IS TRUE AS is_current`

  const pathColumns = sql`p.id,p.name,s.code AS specialization_code,s.name AS specialization_name,
 s.description AS specialization_description,k.code AS kind_code,k.name AS kind_name,c.code AS scope_code,c.name AS scope_name`

  const pathSource = sql`qualification_paths p
 JOIN specializations s ON s.id=p.specialization_id
 JOIN qualification_kinds k ON k.id=p.qualification_kind_id
 JOIN qualification_scopes c ON c.id=p.qualification_scope_id`

  const revisionReferences = (
    revisionId: QuestionRevisionId | OralRevisionId,
    revisionColumn: 'written_revision_id' | 'oral_revision_id',
  ) => {
    const column = sql(revisionColumn)

    return sql`SELECT f.position,d.id AS document_id,d.abbreviation AS document_abbreviation,d.title AS document_title,
 f.address,f.pdf_page AS page,f.kind,f.is_critical,latest.id AS current_edition_id,latest.label AS current_edition_label,
 checked.id AS verified_edition_id,checked.label AS verified_edition_label,f.verification_reasoning
 FROM question_references f
 JOIN reference_documents d ON d.id=f.document_id
 LEFT JOIN document_editions latest ON latest.id=d.current_edition_id AND latest.published_at IS NOT NULL
 LEFT JOIN document_editions checked ON checked.id=f.verified_edition_id
 WHERE f.${column}=${revisionId} ORDER BY f.position`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(RevisionReference))),
    )
  }

  const workItems = (
    kind: typeof writtenQuestionRevision | typeof oralQuestionRevision,
    questionId: WrittenQuestionId | OralQuestionId,
    page: CataloguePageRequest,
  ) =>
    Effect.gen(function* () {
      const linked = sql`work_items w WHERE w.id IN (SELECT linked.item_id FROM ${linkedWork(kind)} AS linked WHERE linked.question_id=${questionId})`

      return yield* paginateWorkItems(page, {
        count: sql`SELECT count(*)::int AS total FROM ${linked}`,
        select: ({ orderBy, limit, offset }) =>
          sql`SELECT w.id,w.kind,w.title,w.status,w.priority,w.created_at FROM ${linked} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(LinkedWorkItem))),
          ),
      })
    }).pipe(toReadError)

  return {
    linkedWork,
    state,
    knowledgeCheckReapprovalSource,
    knowledgeCheckNeedsReapproval,
    questionStateConditions,
    openWorkItemConditions,
    onOralPathConditions,
    paginateRevisions,
    paginatePathChanges,
    revisionSummary,
    pathColumns,
    pathSource,
    revisionReferences,
    workItems,
  }
}
