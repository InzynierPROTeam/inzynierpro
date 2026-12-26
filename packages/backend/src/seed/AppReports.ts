import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

const Presence = Schema.Tuple([Schema.Struct({ present: Schema.Boolean })])

export const seedDemoAppReports = Effect.fn('Seed.AppReports.seedDemoAppReports')(function* (
  userId: UserId,
  now: DateTime.Utc,
) {
  const sql = yield* SqlClient.SqlClient

  const [reports] =
    yield* sql`SELECT EXISTS (SELECT 1 FROM app_reports WHERE user_id=${userId}) AS present`.pipe(
      Effect.flatMap(Schema.decodeUnknownEffect(Presence)),
    )

  if (reports.present) {
    return
  }

  const daysAgo = (days: number) => DateTime.formatIso(DateTime.subtract(now, { days }))

  yield* sql`INSERT INTO app_reports (user_id,submission_id,category,text,page_url,client_version,status,editor_reply,created_at)
 VALUES (${userId},uuidv7(),'bug','Na telefonie przycisk „Dalej” w sesji nauki chowa się pod paskiem przeglądarki.','http://localhost:8001/pisemny','seed','resolved','Dziękujemy, poprawiliśmy układ sesji na małych ekranach.',${daysAgo(6)})`

  yield* sql`INSERT INTO app_reports (user_id,submission_id,category,text,page_url,client_version,created_at)
 VALUES (${userId},uuidv7(),'idea','Przydałby się tryb ciemny w czytniku aktów prawnych.','http://localhost:8001/zrodla','seed',${daysAgo(2)})`
})
