import { descendingSort } from '@inzpro/domain/common/pagination'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  noQuestionDraft,
  questionBodyColumn,
  questionDocumentColumn,
  questionUpdatedAtColumn,
  unverifiedQuestionDraft,
  verifiedQuestionDraft,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Effect, Layer, Option, Schema } from 'effect'
import { SqlClient, type Statement } from 'effect/sql'
import { makeOffsetPaginator } from '~api/lib/offset-pagination.js'

import {
  type WrittenCatalogueFilter,
  WrittenCatalogueReader,
} from '../application/written-catalogue.reader.js'
import {
  WrittenPathChangeEntry,
  WrittenQuestionHead,
  WrittenQuestionSummary,
  WrittenRevisionAnswer,
  WrittenRevisionHead,
  WrittenRevisionSummary,
} from '../domain/written-catalogue.model.js'
import {
  AssignmentRow,
  catalogueFragments,
  toContentPath,
  toReadError,
} from './catalogue-fragments.reader.postgres.js'

export const WrittenCatalogueReaderLive = Layer.effect(
  WrittenCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const {
      linkedWork,
      state,
      paginateRevisions,
      paginatePathChanges,
      revisionSummary,
      pathColumns,
      pathSource,
      revisionReferences,
      workItems,
      questionStateConditions,
    } = catalogueFragments(sql)

    const catalogue = sql`(SELECT q.id AS question_id,q.document_id,d.abbreviation AS document_abbreviation,current.body,${state} AS state,
 CASE WHEN draft.id IS NULL THEN ${noQuestionDraft}
 WHEN draft.verified_at IS NULL THEN ${unverifiedQuestionDraft}
 ELSE ${verifiedQuestionDraft} END AS draft_state,
 (SELECT count(*)::int FROM path_questions pq WHERE pq.question_id=q.id) AS path_count,
 (SELECT count(*)::int FROM ${linkedWork(writtenQuestionRevision)} AS linked JOIN work_items w ON w.id=linked.item_id WHERE linked.question_id=q.id AND w.status IN ('open','in_progress')) AS open_work_item_count,
 greatest(q.updated_at,(SELECT max(r.updated_at) FROM question_revisions r WHERE r.question_id=q.id)) AS updated_at
 FROM written_questions q
 JOIN reference_documents d ON d.id=q.document_id
 JOIN question_revisions current ON current.id=q.current_revision_id
 LEFT JOIN question_revisions draft ON draft.question_id=q.id AND draft.published_at IS NULL) AS catalogue`

    const catalogueConditions = (filter: WrittenCatalogueFilter) => {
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

      conditions.push(...questionStateConditions(filter))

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

    const revisionSource = sql`question_revisions r
 JOIN written_questions q ON q.id=r.question_id
 LEFT JOIN users u ON u.id=r.author_id`

    return WrittenCatalogueReader.of({
      questions: Effect.fn('WrittenCatalogueReader.questions')(function* (filter) {
        const where = catalogueConditions(filter)

        return yield* paginateQuestions(filter, {
          count: sql`SELECT count(*)::int AS total FROM ${catalogue} WHERE ${where}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT * FROM ${catalogue} WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(WrittenQuestionSummary))),
            ),
        })
      }, toReadError),
      question: Effect.fn('WrittenCatalogueReader.question')(function* (questionId) {
        const rows =
          yield* sql`SELECT d.id AS document_id,d.abbreviation AS document_abbreviation,d.title AS document_title,${state} AS state,
 CASE WHEN current.published_at IS NOT NULL THEN current.id END AS published_revision_id,
 draft.id AS draft_revision_id,draft.draft_version
 FROM written_questions q
 JOIN reference_documents d ON d.id=q.document_id
 JOIN question_revisions current ON current.id=q.current_revision_id
 LEFT JOIN question_revisions draft ON draft.question_id=q.id AND draft.published_at IS NULL
 WHERE q.id=${questionId} LIMIT 1`

        const [head] = yield* Schema.decodeUnknownEffect(Schema.Array(WrittenQuestionHead))(rows)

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
      revisions: Effect.fn('WrittenCatalogueReader.revisions')(function* (questionId, page) {
        return yield* paginateRevisions(page, {
          count: sql`SELECT count(*)::int AS total FROM question_revisions WHERE question_id=${questionId}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT ${revisionSummary} FROM ${revisionSource} WHERE r.question_id=${questionId} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(WrittenRevisionSummary))),
            ),
        })
      }, toReadError),
      revision: Effect.fn('WrittenCatalogueReader.revision')(function* (questionId, revisionId) {
        const rows =
          yield* sql`SELECT ${revisionSummary},r.draft_version AS version,r.body,r.explanation,r.withdrawal_reason,
 r.verified_at,(SELECT name FROM users WHERE id=r.verified_by) AS verifier_name,r.verification_reasoning AS expert_reasoning,
 (SELECT coalesce(sum(answer_count),0)::int FROM written_question_statistics s WHERE s.question_revision_id=r.id) AS answer_count,
 (SELECT coalesce(sum(correct_count),0)::int FROM written_question_statistics s WHERE s.question_revision_id=r.id) AS correct_count
 FROM ${revisionSource} WHERE r.question_id=${questionId} AND r.id=${revisionId} LIMIT 1`

        const [head] = yield* Schema.decodeUnknownEffect(Schema.Array(WrittenRevisionHead))(rows)

        if (!head) {
          return Option.none()
        }

        const answers = yield* sql`SELECT a.id,a.text,a.is_correct,
 (SELECT coalesce(sum(selection_count),0)::int FROM written_answer_option_statistics s WHERE s.question_revision_id=a.question_revision_id AND s.question_answer_id=a.id) AS selection_count
 FROM question_answers a WHERE a.question_revision_id=${revisionId} ORDER BY a.created_at,a.id`.pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(WrittenRevisionAnswer))),
        )

        const references = yield* revisionReferences(revisionId, 'written_revision_id')

        return Option.some({ ...head, answers, references })
      }, toReadError),
      pathChanges: Effect.fn('WrittenCatalogueReader.pathChanges')(function* (questionId, page) {
        return yield* paginatePathChanges(page, {
          count: sql`SELECT count(*)::int AS total FROM written_question_path_changes WHERE question_id=${questionId}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT c.id,p.name AS path_name,c.change,u.name AS actor_name,c.changed_at
 FROM written_question_path_changes c
 JOIN qualification_paths p ON p.id=c.qualification_path_id
 LEFT JOIN users u ON u.id=c.actor_id
 WHERE c.question_id=${questionId}
 ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(WrittenPathChangeEntry))),
            ),
        })
      }, toReadError),
      workItems: Effect.fn('WrittenCatalogueReader.workItems')((questionId, page) =>
        workItems(writtenQuestionRevision, questionId, page),
      ),
    })
  }),
)
