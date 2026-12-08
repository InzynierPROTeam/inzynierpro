import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { type CursorPageRequest, makeCursorPaginator } from '~api/lib/cursor-pagination.js'
import { StudyReadError } from '~api/modules/oral-study/application/errors.js'

const CandidateRow = Schema.Struct({ questionId: OralQuestionId, oralRevisionId: OralRevisionId })

const FavoriteQuestionRow = Schema.Struct({
  questionId: OralQuestionId,
  body: RichContent,
  categoryId: OralQuestionCategoryId,
  categoryName: Schema.NonEmptyString,
  hasNote: Schema.Boolean,
  favoritedAt: DateTimeUtc,
})

export const oralFavoritesReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const favoriteQuestions = (
    userId: UserId,
    pathId: QualificationPathId,
    categoryId: Option.Option<OralQuestionCategoryId>,
  ) => sql`FROM oral_favorite_questions f
 JOIN path_oral_questions pq ON pq.question_id=f.question_id AND pq.qualification_path_id=${pathId}
 JOIN path_oral_categories pc ON pc.qualification_path_id=pq.qualification_path_id AND pc.category_id=pq.category_id
 JOIN oral_questions q ON q.id=f.question_id
 JOIN oral_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL AND r.withdrawn_at IS NULL
 WHERE ${sql.and([
   sql`f.user_id=${userId}`,
   ...Option.match(categoryId, { onNone: () => [], onSome: id => [sql`pq.category_id=${id}`] }),
 ])}`

  const favoriteQuestionsPage = makeCursorPaginator(
    sql,
    Schema.Struct({ favoritedAt: DateTimeUtc, questionId: OralQuestionId }),
    [
      ['favoritedAt', sql`f.created_at`, 'desc'],
      ['questionId', sql`f.question_id`, 'desc'],
    ],
  )

  return {
    favoriteQuestions: Effect.fn('OralStudyReader.favoriteQuestions')(
      function* (
        userId: UserId,
        pathId: QualificationPathId,
        categoryId: Option.Option<OralQuestionCategoryId>,
        request: CursorPageRequest,
      ) {
        const page = yield* favoriteQuestionsPage(
          request,
          window =>
            sql`SELECT q.id AS question_id,r.body,c.id AS category_id,c.name AS category_name,
 EXISTS (SELECT 1 FROM oral_question_notes n WHERE n.user_id=${userId} AND n.question_id=q.id) AS has_note,
 f.created_at AS favorited_at
 FROM oral_favorite_questions f
 JOIN path_oral_questions pq ON pq.question_id=f.question_id AND pq.qualification_path_id=${pathId}
 JOIN oral_questions q ON q.id=f.question_id
 JOIN oral_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL AND r.withdrawn_at IS NULL
 JOIN oral_question_categories c ON c.id=pq.category_id
 WHERE ${sql.and([
   sql`f.user_id=${userId}`,
   ...Option.match(categoryId, { onNone: () => [], onSome: id => [sql`pq.category_id=${id}`] }),
   window.after,
 ])} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(FavoriteQuestionRow))),
            ),
          row => ({ favoritedAt: row.favoritedAt, questionId: row.questionId }),
        )

        return {
          ...page,
          data: page.data.map(row => ({
            questionId: row.questionId,
            body: row.body,
            category: { id: row.categoryId, name: row.categoryName },
            hasNote: row.hasNote,
          })),
        }
      },
      Effect.catchTags({
        SqlError: cause => Effect.fail(new StudyReadError({ cause })),
        SchemaError: cause => Effect.fail(new StudyReadError({ cause })),
      }),
    ),
    favoriteQuestionCount: Effect.fn('OralStudyReader.favoriteQuestionCount')(
      function* (userId, pathId, categoryId) {
        const rows =
          yield* sql`SELECT count(*)::integer AS count ${favoriteQuestions(userId, pathId, categoryId)}`

        const [row] = yield* Schema.decodeUnknownEffect(
          Schema.Tuple([Schema.Struct({ count: QuestionCount })]),
        )(rows)

        return row.count
      },
      Effect.mapError(cause => new StudyReadError({ cause })),
    ),
    favoriteCandidates: Effect.fn('OralStudyReader.favoriteCandidates')(
      function* (userId, pathId, categoryId, limit) {
        const rows =
          yield* sql`SELECT q.id AS question_id,r.id AS oral_revision_id ${favoriteQuestions(userId, pathId, categoryId)} ORDER BY pc.position,q.category_position,q.id LIMIT ${limit}`

        return yield* Schema.decodeUnknownEffect(Schema.Array(CandidateRow))(rows)
      },
      Effect.mapError(cause => new StudyReadError({ cause })),
    ),
  }
})
