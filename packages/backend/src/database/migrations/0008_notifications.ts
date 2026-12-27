import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE notifications (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind text NOT NULL CHECK (kind IN ('badge_earned','material_update','report_resolved','exam_date_change')),
    payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
    read_at timestamptz(3),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER notifications_updated_at BEFORE UPDATE ON notifications FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE INDEX notifications_by_user ON notifications (user_id, created_at DESC, id DESC)`
  yield* sql`CREATE INDEX notifications_unread_first_by_user ON notifications (user_id, (read_at IS NOT NULL), created_at DESC, id DESC)`
  yield* sql`CREATE INDEX notifications_unread_by_user ON notifications (user_id, created_at DESC, id DESC) WHERE read_at IS NULL`
})
