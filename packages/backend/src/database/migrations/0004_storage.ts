import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE stored_files (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    storage_key text NOT NULL UNIQUE CHECK (length(storage_key) > 0),
    media_type text NOT NULL CHECK (media_type IN ('image/png','image/jpeg','image/webp','application/pdf')),
    width integer CHECK (width > 0),
    height integer CHECK (height > 0),
    size_bytes integer NOT NULL CHECK (size_bytes > 0),
    page_count integer CHECK (page_count > 0),
    CHECK (CASE WHEN media_type = 'application/pdf' THEN width IS NULL AND height IS NULL AND page_count IS NOT NULL ELSE width IS NOT NULL AND height IS NOT NULL AND page_count IS NULL END),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER stored_files_updated_at BEFORE UPDATE ON stored_files FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE pending_files (
    storage_key text PRIMARY KEY CHECK (length(storage_key) > 0),
    purpose text NOT NULL CHECK (purpose IN ('source_pdf','content_image','source_import','candidate_image')),
    owner_id uuid,
    media_type text NOT NULL CHECK (media_type IN ('image/png','image/jpeg','image/webp','application/pdf')),
    CHECK ((purpose IN ('content_image','candidate_image')) = (media_type <> 'application/pdf')),
    CHECK ((purpose IN ('source_import','candidate_image')) = (owner_id IS NULL)),
    created_at timestamptz(3) NOT NULL
  )`
  yield* sql`CREATE INDEX pending_files_by_age ON pending_files (created_at, storage_key)`
})
