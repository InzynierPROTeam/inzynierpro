import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  OralCategoryPosition,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralQuestionCategoryId,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  PathDocumentPosition,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionChange } from '@inzpro/domain/modules/material-updates/material-update'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Layer, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeCursorPaginator } from '~api/lib/cursor-pagination.js'

import { MaterialUpdatesReadError } from '../application/errors.js'
import { MaterialUpdateReader } from '../application/material-update.reader.js'
import { QuestionEventKind, revisionWithdrawal } from '../domain/material-update.model.js'

const WrittenEventRow = Schema.Struct({
  questionId: WrittenQuestionId,
  kind: QuestionEventKind,
  at: DateTimeUtc,
})

const OralEventRow = Schema.Struct({
  questionId: OralQuestionId,
  kind: QuestionEventKind,
  at: DateTimeUtc,
})

const ChangedWrittenQuestionRow = Schema.Struct({
  questionId: WrittenQuestionId,
  change: QuestionChange,
  changedAt: DateTimeUtc,
  isWithdrawn: Schema.Boolean,
  body: Schema.NonEmptyString,
  documentCode: ReferenceDocumentCode,
  documentTitle: Schema.String,
  documentPosition: PathDocumentPosition,
})

const ChangedOralQuestionRow = Schema.Struct({
  questionId: OralQuestionId,
  change: QuestionChange,
  changedAt: DateTimeUtc,
  isWithdrawn: Schema.Boolean,
  body: RichContent,
  categoryId: OralQuestionCategoryId,
  categoryName: Schema.String,
  categoryPosition: PathOralCategoryPosition,
  questionPosition: OralCategoryPosition,
})

const Presence = Schema.Array(Schema.Struct({ present: Schema.Boolean }))

export const MaterialUpdateReaderLive = Layer.effect(
  MaterialUpdateReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const writtenQuestionsPage = makeCursorPaginator(
      sql,
      Schema.Struct({ documentPosition: PathDocumentPosition, questionId: WrittenQuestionId }),
      [
        ['documentPosition', sql`pd.position`, 'asc'],
        ['questionId', sql`q.id`, 'asc'],
      ],
    )

    const oralQuestionsPage = makeCursorPaginator(
      sql,
      Schema.Struct({
        categoryPosition: PathOralCategoryPosition,
        questionPosition: OralCategoryPosition,
        questionId: OralQuestionId,
      }),
      [
        ['categoryPosition', sql`pc.position`, 'asc'],
        ['questionPosition', sql`q.category_position`, 'asc'],
        ['questionId', sql`q.id`, 'asc'],
      ],
    )

    return MaterialUpdateReader.of({
      questionEvents: Effect.fn('MaterialUpdateReader.questionEvents')(
        function* (pathId, window) {
          const from = DateTime.formatIso(window.from)
          const until = DateTime.formatIso(window.until)

          const written = yield* sql`SELECT r.question_id,r.change_kind AS kind,r.published_at AS at
 FROM path_questions pq JOIN question_revisions r ON r.question_id=pq.question_id
 WHERE pq.qualification_path_id=${pathId} AND r.published_at>${from} AND r.published_at<=${until}
 UNION ALL
 SELECT r.question_id,${revisionWithdrawal},r.withdrawn_at
 FROM path_questions pq JOIN written_questions q ON q.id=pq.question_id JOIN question_revisions r ON r.id=q.current_revision_id
 WHERE pq.qualification_path_id=${pathId} AND r.withdrawn_at>${from} AND r.withdrawn_at<=${until}`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(WrittenEventRow))),
          )

          const oral = yield* sql`SELECT r.question_id,r.change_kind AS kind,r.published_at AS at
 FROM path_oral_questions pq JOIN oral_revisions r ON r.question_id=pq.question_id
 WHERE pq.qualification_path_id=${pathId} AND r.published_at>${from} AND r.published_at<=${until}
 UNION ALL
 SELECT r.question_id,${revisionWithdrawal},r.withdrawn_at
 FROM path_oral_questions pq JOIN oral_questions q ON q.id=pq.question_id JOIN oral_revisions r ON r.id=q.current_revision_id
 WHERE pq.qualification_path_id=${pathId} AND r.withdrawn_at>${from} AND r.withdrawn_at<=${until}`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(OralEventRow))),
          )

          return { written, oral }
        },
        Effect.mapError(cause => new MaterialUpdatesReadError({ cause })),
      ),
      exists: Effect.fn('MaterialUpdateReader.exists')(
        function* ({ pathId, materialUpdateId }) {
          const rows =
            yield* sql`SELECT true AS present FROM material_updates WHERE id=${materialUpdateId} AND qualification_path_id=${pathId} LIMIT 1`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Presence)),
            )

          return rows.length > 0
        },
        Effect.mapError(cause => new MaterialUpdatesReadError({ cause })),
      ),
      writtenQuestions: Effect.fn('MaterialUpdateReader.writtenQuestions')(
        function* ({ pathId, materialUpdateId }, request) {
          const page = yield* writtenQuestionsPage(
            request,
            window =>
              sql`SELECT q.id AS question_id,c.change,COALESCE(r.withdrawn_at,r.published_at) AS changed_at,r.withdrawn_at IS NOT NULL AS is_withdrawn,r.body,d.code AS document_code,d.title AS document_title,pd.position AS document_position
 FROM material_update_written_questions c JOIN written_questions q ON q.id=c.question_id
 JOIN question_revisions r ON r.id=q.current_revision_id
 JOIN path_questions pq ON pq.question_id=q.id AND pq.qualification_path_id=${pathId}
 JOIN path_documents pd ON pd.qualification_path_id=pq.qualification_path_id AND pd.document_id=pq.document_id
 JOIN reference_documents d ON d.id=pq.document_id
 WHERE c.material_update_id=${materialUpdateId} AND ${window.after} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ChangedWrittenQuestionRow))),
              ),
            row => ({ documentPosition: row.documentPosition, questionId: row.questionId }),
          )

          return {
            ...page,
            data: page.data.map(row => ({
              questionId: row.questionId,
              change: row.change,
              changedAt: row.changedAt,
              isWithdrawn: row.isWithdrawn,
              body: row.body,
              document: { code: row.documentCode, title: row.documentTitle },
            })),
          }
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new MaterialUpdatesReadError({ cause })),
          SchemaError: cause => Effect.fail(new MaterialUpdatesReadError({ cause })),
        }),
      ),
      oralQuestions: Effect.fn('MaterialUpdateReader.oralQuestions')(
        function* ({ pathId, materialUpdateId }, request) {
          const page = yield* oralQuestionsPage(
            request,
            window =>
              sql`SELECT q.id AS question_id,c.change,COALESCE(r.withdrawn_at,r.published_at) AS changed_at,r.withdrawn_at IS NOT NULL AS is_withdrawn,r.body,cat.id AS category_id,cat.name AS category_name,pc.position AS category_position,q.category_position AS question_position
 FROM material_update_oral_questions c JOIN oral_questions q ON q.id=c.question_id
 JOIN oral_revisions r ON r.id=q.current_revision_id
 JOIN path_oral_questions pq ON pq.question_id=q.id AND pq.qualification_path_id=${pathId}
 JOIN path_oral_categories pc ON pc.qualification_path_id=pq.qualification_path_id AND pc.category_id=pq.category_id
 JOIN oral_question_categories cat ON cat.id=pq.category_id
 WHERE c.material_update_id=${materialUpdateId} AND ${window.after} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ChangedOralQuestionRow))),
              ),
            row => ({
              categoryPosition: row.categoryPosition,
              questionPosition: row.questionPosition,
              questionId: row.questionId,
            }),
          )

          return {
            ...page,
            data: page.data.map(row => ({
              questionId: row.questionId,
              change: row.change,
              changedAt: row.changedAt,
              isWithdrawn: row.isWithdrawn,
              body: row.body,
              category: { id: row.categoryId, name: row.categoryName },
            })),
          }
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new MaterialUpdatesReadError({ cause })),
          SchemaError: cause => Effect.fail(new MaterialUpdatesReadError({ cause })),
        }),
      ),
    })
  }),
)
