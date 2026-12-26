import { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

const Presence = Schema.Tuple([Schema.Struct({ present: Schema.Boolean })])

const QuestionRow = Schema.Struct({ questionId: Uuid, revisionId: Uuid })

const writtenNotes = [
  'Zapamiętać: termin liczy się od dnia doręczenia decyzji, nie od jej wydania.',
  'Mylę z art. 30 – tu chodzi o zgłoszenie, a nie o pozwolenie na budowę.',
  'Pytanie wraca często na egzaminie. Wypisać wyjątki na fiszkę.',
]

const oralNotes = [
  'Odpowiadając, zacząć od podstawy prawnej, potem podać przykład z praktyki.',
  'Komisja dopytuje zwykle o obowiązki kierownika budowy przy odbiorach.',
]

export const seedDemoFavoritesAndNotes = Effect.fn(
  'Seed.PersonalQuestions.seedDemoFavoritesAndNotes',
)(function* (
  userId: UserId,
  now: DateTime.Utc,
  paths: { readonly written: string; readonly oral: string },
) {
  const sql = yield* SqlClient.SqlClient

  const [personalQuestions] =
    yield* sql`SELECT EXISTS (SELECT 1 FROM written_favorite_questions WHERE user_id=${userId}
 UNION ALL SELECT 1 FROM written_question_notes WHERE user_id=${userId}
 UNION ALL SELECT 1 FROM oral_favorite_questions WHERE user_id=${userId}
 UNION ALL SELECT 1 FROM oral_question_notes WHERE user_id=${userId}) AS present`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Presence)),
    )

  if (personalQuestions.present) {
    return
  }

  const written = yield* sql`SELECT question_id,revision_id FROM (
 SELECT q.id AS question_id,r.id AS revision_id,row_number() OVER (PARTITION BY pq.document_id ORDER BY q.id) AS rank
 FROM path_questions pq JOIN written_questions q ON q.id=pq.question_id
 JOIN question_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL AND r.withdrawn_at IS NULL
 WHERE pq.qualification_path_id=${paths.written}
 ) c WHERE rank<=2 ORDER BY rank,question_id LIMIT 6`.pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(QuestionRow))),
  )

  const oral = yield* sql`SELECT question_id,revision_id FROM (
 SELECT q.id AS question_id,r.id AS revision_id,row_number() OVER (PARTITION BY pq.category_id ORDER BY q.id) AS rank
 FROM path_oral_questions pq JOIN oral_questions q ON q.id=pq.question_id
 JOIN oral_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL AND r.withdrawn_at IS NULL
 WHERE pq.qualification_path_id=${paths.oral}
 ) c WHERE rank<=2 ORDER BY rank,question_id LIMIT 4`.pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(QuestionRow))),
  )

  const hoursAgo = (hours: number) => DateTime.formatIso(DateTime.subtract(now, { hours }))

  for (const [index, question] of written.entries()) {
    yield* sql`INSERT INTO written_favorite_questions (user_id,question_id,created_at)
 VALUES (${userId},${question.questionId},${hoursAgo(10 * (index + 1))})`
  }

  for (const [index, question] of written.slice(0, writtenNotes.length).entries()) {
    yield* sql`INSERT INTO written_question_notes (user_id,question_id,question_revision_id,body,created_at,updated_at)
 VALUES (${userId},${question.questionId},${question.revisionId},${writtenNotes[index]},${hoursAgo(30 * (index + 1))},${hoursAgo(12 * (index + 1))})`
  }

  for (const [index, question] of oral.entries()) {
    yield* sql`INSERT INTO oral_favorite_questions (user_id,question_id,created_at)
 VALUES (${userId},${question.questionId},${hoursAgo(8 * (index + 1))})`
  }

  for (const [index, question] of oral.slice(0, oralNotes.length).entries()) {
    yield* sql`INSERT INTO oral_question_notes (user_id,question_id,oral_revision_id,body,created_at,updated_at)
 VALUES (${userId},${question.questionId},${question.revisionId},${oralNotes[index]},${hoursAgo(26 * (index + 1))},${hoursAgo(9 * (index + 1))})`
  }
})
