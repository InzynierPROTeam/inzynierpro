import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE app_reports (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    category text NOT NULL CHECK (category IN ('bug','idea','other')),
    text text NOT NULL CHECK (char_length(text) <= 2000 AND text ~ '[^[:space:]]'),
    page_url text NOT NULL CHECK (char_length(page_url) <= 2048 AND page_url ~ '^https?://[^[:space:]]+$'),
    client_version text NOT NULL CHECK (char_length(client_version) BETWEEN 1 AND 64),
    status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','in_review','resolved','rejected')),
    editor_reply text CHECK (char_length(editor_reply) <= 4000 AND editor_reply ~ '[^[:space:]]'),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER app_reports_updated_at BEFORE UPDATE ON app_reports FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE INDEX app_reports_by_author ON app_reports (user_id, created_at DESC, id DESC)`
})
