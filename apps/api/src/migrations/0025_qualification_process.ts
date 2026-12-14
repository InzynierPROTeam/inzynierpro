import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE process_stages (
    id uuid PRIMARY KEY DEFAULT uuidv7(), general_chamber_id uuid NOT NULL REFERENCES general_chambers(id),
    code text NOT NULL, name text NOT NULL, description jsonb NOT NULL,
    phase text NOT NULL CHECK (phase IN ('formalities','exam','after-exam')),
    sort_order integer NOT NULL, published boolean NOT NULL DEFAULT false,
    source_url text NOT NULL, checked_at timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now(),
    UNIQUE (general_chamber_id, code), UNIQUE (general_chamber_id, sort_order)
  )`
  yield* sql`CREATE TRIGGER process_stages_updated_at BEFORE UPDATE ON process_stages FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE process_stage_dates (
    id uuid PRIMARY KEY DEFAULT uuidv7(), stage_id uuid NOT NULL REFERENCES process_stages(id) ON DELETE CASCADE,
    exam_session_id uuid NOT NULL REFERENCES exam_sessions(id),
    district_chamber_id uuid REFERENCES district_chambers(id),
    starts_at timestamptz(3) NOT NULL, ends_at timestamptz(3), is_confirmed boolean NOT NULL,
    source_url text NOT NULL, checked_at timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now(),
    CHECK (ends_at IS NULL OR ends_at > starts_at)
  )`
  yield* sql`CREATE UNIQUE INDEX process_stage_dates_scope ON process_stage_dates (stage_id, exam_session_id, district_chamber_id) NULLS NOT DISTINCT`
  yield* sql`CREATE INDEX process_stage_dates_session ON process_stage_dates (exam_session_id)`
  yield* sql`CREATE TRIGGER process_stage_dates_updated_at BEFORE UPDATE ON process_stage_dates FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
})
