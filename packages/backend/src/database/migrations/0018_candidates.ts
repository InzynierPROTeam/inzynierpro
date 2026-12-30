import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE candidate_batches (
id uuid PRIMARY KEY DEFAULT uuidv7(), origin text NOT NULL CHECK(origin IN ('manual','initial','recalled','mcp')),
label text NOT NULL, description text, catalogue jsonb, created_at timestamptz(3) NOT NULL DEFAULT now(),
UNIQUE(id,origin))`
  yield* sql`CREATE TABLE question_candidates (
id uuid PRIMARY KEY DEFAULT uuidv7(), batch_id uuid NOT NULL, origin text NOT NULL,
external_id uuid UNIQUE, kind text NOT NULL CHECK(kind IN ('written','oral')), question text NOT NULL,
metadata jsonb NOT NULL, status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','claimed','converted','duplicate','rejected','needs_review')),
created_at timestamptz(3) NOT NULL DEFAULT now(),
FOREIGN KEY(batch_id,origin) REFERENCES candidate_batches(id,origin),
CHECK ((origin='initial')=(external_id IS NOT NULL)))`
  yield* sql`CREATE INDEX candidate_queue ON question_candidates(batch_id,status,kind,id)`
  yield* sql`CREATE TABLE candidate_events (
id uuid PRIMARY KEY DEFAULT uuidv7(), candidate_id uuid NOT NULL REFERENCES question_candidates ON DELETE CASCADE,
status text NOT NULL, actor_id uuid REFERENCES users ON DELETE SET NULL, reason text, note text, created_at timestamptz(3) NOT NULL DEFAULT now(),
CHECK(status<>'needs_review' OR length(trim(note))>0 AND note IS NOT NULL),
CHECK(status<>'rejected' OR reason IS NOT NULL AND reason IN ('outdated','not_a_question','out_of_scope','unrepairable')))`
  yield* sql`CREATE INDEX candidate_history ON candidate_events(candidate_id,id)`
  yield* sql`CREATE TABLE candidate_links (
candidate_id uuid NOT NULL REFERENCES question_candidates ON DELETE CASCADE, target_type text NOT NULL CHECK(target_type IN ('draft','question','work_item')),
target_id uuid NOT NULL, PRIMARY KEY(candidate_id,target_type,target_id))`
  yield* sql`CREATE TABLE candidate_images (
candidate_id uuid NOT NULL REFERENCES question_candidates ON DELETE CASCADE, asset_id uuid NOT NULL, storage_key text NOT NULL, PRIMARY KEY(candidate_id,asset_id))`
})
