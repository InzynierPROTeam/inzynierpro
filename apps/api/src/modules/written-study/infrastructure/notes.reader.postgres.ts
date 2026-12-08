import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { type CursorPageRequest, makeCursorPaginator } from '~api/lib/cursor-pagination.js'
import { StudyReadError } from '~api/modules/written-study/application/errors.js'

const QuestionNoteRow = Schema.Struct({
  isWithdrawn: Schema.Boolean,
  questionId: WrittenQuestionId,
  body: Schema.NonEmptyString,
  documentId: ReferenceDocumentId,
  documentAbbreviation: Schema.NonEmptyString,
  documentTitle: Schema.NonEmptyString,
  isFavorite: Schema.Boolean,
  noteText: QuestionNoteText,
  noteUpdatedAt: DateTimeUtc,
  noteRefersToEarlierWording: Schema.Boolean,
})

export const writtenNotesReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const questionNotesPage = makeCursorPaginator(
    sql,
    Schema.Struct({ noteUpdatedAt: DateTimeUtc, questionId: WrittenQuestionId }),
    [
      ['noteUpdatedAt', sql`n.updated_at`, 'desc'],
      ['questionId', sql`n.question_id`, 'desc'],
    ],
  )

  return {
    questionNotes: Effect.fn('StudyReader.questionNotes')(
      function* (
        userId: UserId,
        pathId: QualificationPathId,
        documentId: Option.Option<ReferenceDocumentId>,
        request: CursorPageRequest,
      ) {
        const page = yield* questionNotesPage(
          request,
          window =>
            sql`SELECT q.id AS question_id,r.withdrawn_at IS NOT NULL AS is_withdrawn,r.body,d.id AS document_id,d.abbreviation AS document_abbreviation,d.title AS document_title,
 EXISTS (SELECT 1 FROM written_favorite_questions f WHERE f.user_id=${userId} AND f.question_id=q.id) AS is_favorite,
 n.body AS note_text,n.updated_at AS note_updated_at,
 coalesce(nr.substantive_revision_id<>r.substantive_revision_id,false) AS note_refers_to_earlier_wording
 FROM written_question_notes n
 JOIN path_questions pq ON pq.qualification_path_id=${pathId} AND pq.question_id=n.question_id
 JOIN written_questions q ON q.id=n.question_id
 JOIN question_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL
 JOIN reference_documents d ON d.id=pq.document_id
 LEFT JOIN question_revisions nr ON nr.id=n.question_revision_id
 WHERE ${sql.and([
   sql`n.user_id=${userId}`,
   ...Option.match(documentId, { onNone: () => [], onSome: id => [sql`pq.document_id=${id}`] }),
   window.after,
 ])} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(QuestionNoteRow))),
            ),
          row => ({ noteUpdatedAt: row.noteUpdatedAt, questionId: row.questionId }),
        )

        return {
          ...page,
          data: page.data.map(row => ({
            questionId: row.questionId,
            isWithdrawn: row.isWithdrawn,
            body: row.body,
            document: {
              id: row.documentId,
              abbreviation: row.documentAbbreviation,
              title: row.documentTitle,
            },
            isFavorite: row.isFavorite,
            note: {
              text: row.noteText,
              updatedAt: row.noteUpdatedAt,
              refersToEarlierWording: row.noteRefersToEarlierWording,
            },
          })),
        }
      },
      Effect.catchTags({
        SqlError: cause => Effect.fail(new StudyReadError({ cause })),
        SchemaError: cause => Effect.fail(new StudyReadError({ cause })),
      }),
    ),
  }
})
