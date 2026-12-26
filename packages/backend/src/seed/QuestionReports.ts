import { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

const Presence = Schema.Tuple([Schema.Struct({ present: Schema.Boolean })])

const RevisionRow = Schema.Struct({ revisionId: Uuid })

export const seedDemoQuestionReports = Effect.fn('Seed.QuestionReports.seedDemoQuestionReports')(
  function* (
    userId: UserId,
    now: DateTime.Utc,
    paths: { readonly written: string; readonly oral: string },
  ) {
    const sql = yield* SqlClient.SqlClient

    const [reports] =
      yield* sql`SELECT EXISTS (SELECT 1 FROM question_reports WHERE user_id=${userId}) AS present`.pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(Presence)),
      )

    if (reports.present) {
      return
    }

    const written =
      yield* sql`SELECT q.current_revision_id AS revision_id FROM path_questions pq JOIN written_questions q ON q.id=pq.question_id
 JOIN question_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL
 WHERE pq.qualification_path_id=${paths.written} ORDER BY q.id LIMIT 3`.pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(RevisionRow))),
      )

    const oral =
      yield* sql`SELECT q.current_revision_id AS revision_id FROM path_oral_questions pq JOIN oral_questions q ON q.id=pq.question_id
 JOIN oral_revisions r ON r.id=q.current_revision_id AND r.published_at IS NOT NULL
 WHERE pq.qualification_path_id=${paths.oral} ORDER BY q.id LIMIT 1`.pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(RevisionRow))),
      )

    const daysAgo = (days: number) => DateTime.formatIso(DateTime.subtract(now, { days }))

    const [wrongAnswer, outdated, typo] = written

    if (wrongAnswer !== undefined) {
      yield* sql`INSERT INTO question_reports (user_id,qualification_path_id,question_revision_id,kind,comment,location,client_version,status,editor_reply,created_at)
 VALUES (${userId},${paths.written},${wrongAnswer.revisionId},'wrong_answer','Moim zdaniem poprawna jest odpowiedź B, zgodnie z art. 12 ust. 1.','written_session','seed','resolved','Dziękujemy, poprawiliśmy klucz odpowiedzi w nowej wersji pytania.',${daysAgo(9)})`
    }

    if (outdated !== undefined) {
      yield* sql`INSERT INTO question_reports (user_id,qualification_path_id,question_revision_id,kind,comment,location,client_version,created_at)
 VALUES (${userId},${paths.written},${outdated.revisionId},'outdated_legal_basis','Rozporządzenie zostało zmienione w tym roku.','review','seed',${daysAgo(4)})`
    }

    if (typo !== undefined) {
      yield* sql`INSERT INTO question_reports (user_id,qualification_path_id,question_revision_id,kind,location,client_version,created_at)
 VALUES (${userId},${paths.written},${typo.revisionId},'language_error','favourites','seed',${daysAgo(2)})`
    }

    for (const question of oral) {
      yield* sql`INSERT INTO question_reports (user_id,qualification_path_id,oral_revision_id,kind,comment,location,client_version,created_at)
 VALUES (${userId},${paths.oral},${question.revisionId},'other','Brakuje rysunku, do którego odwołuje się pytanie.','oral_session','seed',${daysAgo(1)})`
    }
  },
)
