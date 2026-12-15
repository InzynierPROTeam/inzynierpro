import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE content_uploads (
    id uuid PRIMARY KEY,
    media_type text NOT NULL,
    created_at timestamptz(3) NOT NULL
  )`
  yield* sql`CREATE INDEX content_uploads_by_age ON content_uploads (created_at, id)`
})
