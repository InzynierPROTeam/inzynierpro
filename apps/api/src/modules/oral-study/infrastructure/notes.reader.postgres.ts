import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { type CursorPageRequest, makeCursorPaginator } from '~api/lib/cursor-pagination.js'
import { StudyReadError } from '~api/modules/oral-study/application/errors.js'

const QuestionNoteRow = Schema.Struct({
  isWithdrawn: Schema.Boolean,
  questionId: OralQuestionId,
  body: RichContent,
  categoryId: OralQuestionCategoryId,
  categoryName: Schema.NonEmptyString,
  isFavorite: Schema.Boolean,
  noteText: QuestionNoteText,
  noteUpdatedAt: DateTimeUtc,
  noteRefersToEarlierWording: Schema.Boolean,
})

export const oralNotesReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const questionNotesPage = makeCursorPaginator(
    sql,
    Schema.Struct({ noteUpdatedAt: DateTimeUtc, questionId: OralQuestionId }),
    [
      ['noteUpdatedAt', sql`n.updated_at`, 'desc'],
      ['questionId', sql`n.question_id`, 'desc'],
    ],
  )

  return {
    questionNotes: Effect.fn('OralStudyReader.questionNotes')(
      function* (
        userId: UserId,
        pathId: QualificationPathId,
        categoryId: Option.Option<OralQuestionCategoryId>,
        request: CursorPageRequest,
      ) {
        const page = yield* questionNotesPage(
          request,
          window =>
            sql`SELECT q.id AS question_id,r.withdrawn_at IS NOT NULL AS is_withdrawn,r.body,c.id AS category_id,c.name AS category_name,
 EXISTS (SELECT 1 FROM oral_favorite_questions f WHERE f.user_id=${userId} AND f.question_id=q.id) AS is_favorite,
 n.body AS note_text,n.updated_at AS note_updated_at,
 coalesce(nr.substantive_revision_id<>r.substantive_revision_id,false) AS note_refers_to_earlier_wording
 FROM oral_question_notes n
 JOIN path_oral_questions pq ON pq.question_id=n.question_id AND pq.qualification_path_id=${pathId}
 JOIN oral_questions q ON q.id=n.question_id
 JOIN oral_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL
 JOIN oral_question_categories c ON c.id=pq.category_id
 LEFT JOIN oral_revisions nr ON nr.id=n.oral_revision_id
 WHERE ${sql.and([
   sql`n.user_id=${userId}`,
   ...Option.match(categoryId, { onNone: () => [], onSome: id => [sql`pq.category_id=${id}`] }),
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
            category: { id: row.categoryId, name: row.categoryName },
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
