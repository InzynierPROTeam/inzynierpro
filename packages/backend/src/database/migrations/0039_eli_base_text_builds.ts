import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`CREATE TABLE eli_builds (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    identifier text NOT NULL,
    amendments jsonb,
    edition_id uuid REFERENCES document_editions(id),
    report jsonb,
    CHECK ((edition_id IS NULL) = (report IS NULL))
  )`
  yield* sql`CREATE TABLE edition_official_files (
    edition_id uuid NOT NULL REFERENCES document_editions(id),
    position integer NOT NULL CHECK (position >= 0),
    asset_id uuid NOT NULL REFERENCES content_assets(id),
    title text NOT NULL CHECK (length(title) > 0),
    source_url text NOT NULL CHECK (source_url ~ '^https?://[^[:space:]]+$'),
    PRIMARY KEY (edition_id, position)
  )`
  yield* sql`CREATE INDEX eli_builds_by_identifier ON eli_builds (identifier, id DESC)`
  yield* sql`CREATE INDEX eli_builds_by_edition ON eli_builds (edition_id, id)`
})
