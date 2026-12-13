import { descendingSort } from '@inzpro/domain/common/pagination'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  draftQuestionFilter,
  publishedQuestionState,
  questionBodyColumn,
  questionDocumentColumn,
  questionUpdatedAtColumn,
  unpublishedQuestionState,
  withdrawnQuestionState,
  withOpenWorkItems,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient, type SqlError, type Statement } from 'effect/sql'
import { makeOffsetPaginator, mapOffsetPage } from '~api/lib/offset-pagination.js'

import {
  type CatalogueFilter,
  ContentCatalogueReader,
} from '../application/content-catalogue.reader.js'
import { ContentCatalogueReadError } from '../application/errors.js'
import {
  type ContentPath,
  LinkedWorkItem,
  PathChangeEntry,
  QuestionHead,
  QuestionSummary,
  RevisionAnswer,
  RevisionHead,
  RevisionSummary,
} from '../domain/content-catalogue.model.js'

const DocumentRow = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
})

const pathRowFields = {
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

const PathRow = Schema.Struct(pathRowFields)

const AssignmentRow = Schema.Struct({ ...pathRowFields, assigned: Schema.Boolean })

const DocumentPathRow = Schema.Struct({ ...pathRowFields, documentId: ReferenceDocumentId })

const toContentPath = (row: typeof PathRow.Type): ContentPath => ({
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

const toReadError = Effect.mapError(
  (cause: SqlError.SqlError | Schema.SchemaError) => new ContentCatalogueReadError({ cause }),
)

export const ContentCatalogueReaderLive = Layer.effect(
  ContentCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const linkedWork = sql`(SELECT item_id,target_id AS question_id FROM work_targets WHERE type=${writtenQuestionRevision}
 UNION SELECT s.item_id,e.question_id FROM work_sources s
 JOIN question_reports report ON report.id=s.source_id AND s.type='question_report'
 JOIN editorial_revisions e ON e.revision_id=report.target_revision_id
 WHERE e.type=${writtenQuestionRevision})`

    const state = sql`CASE WHEN current.published_at IS NULL THEN ${unpublishedQuestionState}
 WHEN current.withdrawn_at IS NOT NULL THEN ${withdrawnQuestionState}
 ELSE ${publishedQuestionState} END`

    const catalogue = sql`(SELECT q.id AS question_id,q.document_id,d.abbreviation AS document_abbreviation,current.body,${state} AS state,
 EXISTS(SELECT 1 FROM question_revisions draft WHERE draft.question_id=q.id AND draft.published_at IS NULL) AS has_draft,
 (SELECT count(*)::int FROM path_questions pq WHERE pq.question_id=q.id) AS path_count,
 (SELECT count(*)::int FROM ${linkedWork} AS linked JOIN work_items w ON w.id=linked.item_id WHERE linked.question_id=q.id AND w.status IN ('open','in_progress')) AS open_work_item_count,
 greatest(q.updated_at,(SELECT max(r.updated_at) FROM question_revisions r WHERE r.question_id=q.id)) AS updated_at
 FROM written_questions q
 JOIN reference_documents d ON d.id=q.document_id
 JOIN question_revisions current ON current.id=q.current_revision_id) AS catalogue`

    const catalogueConditions = (filter: CatalogueFilter) => {
      const conditions: Array<Statement.Fragment> = [sql`true`]
      const search = filter.search?.trim()

      if (filter.documentId) {
        conditions.push(sql`document_id=${filter.documentId}`)
      }

      if (filter.pathId) {
        conditions.push(
          sql`EXISTS(SELECT 1 FROM path_questions pq WHERE pq.question_id=catalogue.question_id AND pq.qualification_path_id=${filter.pathId})`,
        )
      }

      if (filter.state === draftQuestionFilter) {
        conditions.push(sql`has_draft`)
      } else if (filter.state) {
        conditions.push(sql`state=${filter.state}`)
      }

      if (filter.openWorkItems) {
        conditions.push(
          filter.openWorkItems === withOpenWorkItems
            ? sql`open_work_item_count>0`
            : sql`open_work_item_count=0`,
        )
      }

      if (search) {
        conditions.push(
          sql`(strpos(lower(body),lower(${search}))>0 OR question_id::text=lower(${search}))`,
        )
      }

      return sql.and(conditions)
    }

    const paginateQuestions = makeOffsetPaginator(sql, {
      columns: {
        [questionUpdatedAtColumn]: sql`updated_at`,
        [questionBodyColumn]: sql`body`,
        [questionDocumentColumn]: sql`document_abbreviation`,
      },
      defaultColumn: questionUpdatedAtColumn,
      uniqueColumn: sql`question_id`,
      defaultDirection: descendingSort,
    })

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

    const paginateDocuments = makeOffsetPaginator(sql, {
      columns: { abbreviation: sql`abbreviation` },
      defaultColumn: 'abbreviation',
      uniqueColumn: sql`id`,
    })

    const paginatePaths = makeOffsetPaginator(sql, {
      columns: { name: sql`p.name` },
      defaultColumn: 'name',
      uniqueColumn: sql`p.id`,
    })

    const revisionSummary = sql`r.id AS revision_id,r.change_kind,r.origin,u.name AS author_name,r.created_at,r.published_at,r.withdrawn_at,
 (r.published_at IS NOT NULL AND q.current_revision_id=r.id) IS TRUE AS is_current`

    const pathColumns = sql`p.id,p.name,s.code AS specialization_code,s.name AS specialization_name,
 s.description AS specialization_description,k.code AS kind_code,k.name AS kind_name,c.code AS scope_code,c.name AS scope_name`

    const pathSource = sql`qualification_paths p
 JOIN specializations s ON s.id=p.specialization_id
 JOIN qualification_kinds k ON k.id=p.qualification_kind_id
 JOIN qualification_scopes c ON c.id=p.qualification_scope_id`

    const revisionSource = sql`question_revisions r
 JOIN written_questions q ON q.id=r.question_id
 LEFT JOIN users u ON u.id=r.author_id`

    return ContentCatalogueReader.of({
      questions: Effect.fn('ContentCatalogueReader.questions')(function* (filter) {
        const where = catalogueConditions(filter)

        return yield* paginateQuestions(filter, {
          count: sql`SELECT count(*)::int AS total FROM ${catalogue} WHERE ${where}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT * FROM ${catalogue} WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(QuestionSummary))),
            ),
        })
      }, toReadError),
      question: Effect.fn('ContentCatalogueReader.question')(function* (questionId) {
        const rows =
          yield* sql`SELECT d.id AS document_id,d.abbreviation AS document_abbreviation,d.title AS document_title,${state} AS state,
 CASE WHEN current.published_at IS NOT NULL THEN current.id END AS published_revision_id,
 draft.id AS draft_revision_id,draft.draft_version
 FROM written_questions q
 JOIN reference_documents d ON d.id=q.document_id
 JOIN question_revisions current ON current.id=q.current_revision_id
 LEFT JOIN question_revisions draft ON draft.question_id=q.id AND draft.published_at IS NULL
 WHERE q.id=${questionId} LIMIT 1`

        const [head] = yield* Schema.decodeUnknownEffect(Schema.Array(QuestionHead))(rows)

        if (!head) {
          return Option.none()
        }

        const assignments = yield* sql`SELECT ${pathColumns},pq.question_id IS NOT NULL AS assigned
 FROM ${pathSource}
 JOIN path_documents pd ON pd.qualification_path_id=p.id
 LEFT JOIN path_questions pq ON pq.qualification_path_id=p.id AND pq.question_id=${questionId}
 WHERE pd.document_id=${head.documentId}
 ORDER BY p.name,p.id`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(AssignmentRow))))

        const paths = assignments.map(row => ({ ...toContentPath(row), assigned: row.assigned }))

        return Option.some({ ...head, questionId, paths })
      }, toReadError),
      revisions: Effect.fn('ContentCatalogueReader.revisions')(function* (questionId, page) {
        return yield* paginateRevisions(page, {
          count: sql`SELECT count(*)::int AS total FROM question_revisions WHERE question_id=${questionId}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT ${revisionSummary} FROM ${revisionSource} WHERE r.question_id=${questionId} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(RevisionSummary))),
            ),
        })
      }, toReadError),
      revision: Effect.fn('ContentCatalogueReader.revision')(function* (questionId, revisionId) {
        const rows =
          yield* sql`SELECT ${revisionSummary},r.draft_version AS version,r.body,r.explanation,r.withdrawal_reason,
 (SELECT coalesce(sum(answer_count),0)::int FROM written_question_statistics s WHERE s.question_revision_id=r.id) AS answer_count,
 (SELECT coalesce(sum(correct_count),0)::int FROM written_question_statistics s WHERE s.question_revision_id=r.id) AS correct_count
 FROM ${revisionSource} WHERE r.question_id=${questionId} AND r.id=${revisionId} LIMIT 1`

        const [head] = yield* Schema.decodeUnknownEffect(Schema.Array(RevisionHead))(rows)

        if (!head) {
          return Option.none()
        }

        const answers = yield* sql`SELECT a.id,a.text,a.is_correct,
 (SELECT coalesce(sum(selection_count),0)::int FROM written_answer_option_statistics s WHERE s.question_revision_id=a.question_revision_id AND s.question_answer_id=a.id) AS selection_count
 FROM question_answers a WHERE a.question_revision_id=${revisionId} ORDER BY a.created_at,a.id`.pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(RevisionAnswer))),
        )

        return Option.some({ ...head, answers })
      }, toReadError),
      pathChanges: Effect.fn('ContentCatalogueReader.pathChanges')(function* (questionId, page) {
        return yield* paginatePathChanges(page, {
          count: sql`SELECT count(*)::int AS total FROM written_question_path_changes WHERE question_id=${questionId}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT c.id,p.name AS path_name,c.change,u.name AS actor_name,c.changed_at
 FROM written_question_path_changes c
 JOIN qualification_paths p ON p.id=c.qualification_path_id
 LEFT JOIN users u ON u.id=c.actor_id
 WHERE c.question_id=${questionId}
 ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(PathChangeEntry))),
            ),
        })
      }, toReadError),
      workItems: Effect.fn('ContentCatalogueReader.workItems')(function* (questionId, page) {
        const linked = sql`work_items w WHERE w.id IN (SELECT linked.item_id FROM ${linkedWork} AS linked WHERE linked.question_id=${questionId})`

        return yield* paginateWorkItems(page, {
          count: sql`SELECT count(*)::int AS total FROM ${linked}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT w.id,w.kind,w.title,w.status,w.priority,w.created_at FROM ${linked} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(LinkedWorkItem))),
            ),
        })
      }, toReadError),
      documents: Effect.fn('ContentCatalogueReader.documents')(function* (filter) {
        const search = filter.search?.trim()

        const where = sql.and([
          search ? sql`strpos(lower(abbreviation || ' ' || title),lower(${search}))>0` : sql`true`,
          filter.id ? sql`id=${filter.id}` : sql`true`,
        ])

        const documents = yield* paginateDocuments(filter, {
          count: sql`SELECT count(*)::int AS total FROM reference_documents WHERE ${where}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT id,abbreviation,title FROM reference_documents WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(DocumentRow))),
            ),
        })

        const documentIds = documents.data.map(document => document.id)

        const paths = Arr.isReadonlyArrayNonEmpty(documentIds)
          ? yield* sql`SELECT pd.document_id,${pathColumns} FROM ${pathSource}
 JOIN path_documents pd ON pd.qualification_path_id=p.id
 WHERE pd.document_id IN ${sql.in(documentIds)}
 ORDER BY p.name,p.id`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(DocumentPathRow))),
            )
          : []

        return mapOffsetPage(documents, document => ({
          ...document,
          paths: paths.filter(path => path.documentId === document.id).map(toContentPath),
        }))
      }, toReadError),
      paths: Effect.fn('ContentCatalogueReader.paths')(function* (filter) {
        const search = filter.search?.trim()

        const where = sql.and([
          search ? sql`strpos(lower(p.name),lower(${search}))>0` : sql`true`,
          filter.id ? sql`p.id=${filter.id}` : sql`true`,
        ])

        const paths = yield* paginatePaths(filter, {
          count: sql`SELECT count(*)::int AS total FROM qualification_paths p WHERE ${where}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT ${pathColumns} FROM ${pathSource} WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(PathRow))),
            ),
        })

        return mapOffsetPage(paths, toContentPath)
      }, toReadError),
    })
  }),
)
