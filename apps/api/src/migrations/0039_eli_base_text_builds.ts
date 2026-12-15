import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`CREATE TABLE eli_builds (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    identifier text NOT NULL,
    edition_id uuid REFERENCES document_editions(id),
    report jsonb,
    CHECK ((edition_id IS NULL) = (report IS NULL))
  )`
  yield* sql`CREATE INDEX eli_builds_by_identifier ON eli_builds (identifier, id DESC)`
})
