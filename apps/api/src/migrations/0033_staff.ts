import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE staff_permissions (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission text NOT NULL CHECK (permission IN ('sources:manage','team:manage','work_items:handle','content:edit','content:verify','content:publish')),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, permission)
  )`
  yield* sql`CREATE TABLE staff_activity (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    actor_kind text NOT NULL CHECK (actor_kind IN ('account','bootstrap')),
    actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    operation text NOT NULL,
    target_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    resource_id uuid,
    occurred_at timestamptz(3) NOT NULL,
    CHECK (actor_kind = 'account' OR actor_user_id IS NULL),
    CHECK (target_user_id IS NULL OR resource_id IS NULL)
  )`
  yield* sql`CREATE INDEX staff_activity_by_time ON staff_activity (occurred_at DESC, id DESC)`
  yield* sql`CREATE INDEX staff_activity_by_actor ON staff_activity (actor_user_id, occurred_at DESC, id DESC)`
  yield* sql`CREATE INDEX staff_activity_by_target ON staff_activity (target_user_id) WHERE target_user_id IS NOT NULL`
  yield* sql`CREATE TABLE staff_access_changes (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    actor_kind text NOT NULL CHECK (actor_kind IN ('account','bootstrap','seed')),
    actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    target_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    item text NOT NULL,
    change text NOT NULL CHECK (change IN ('added','removed')),
    changed_at timestamptz(3) NOT NULL,
    CHECK (actor_kind = 'account' OR actor_user_id IS NULL)
  )`
  yield* sql`CREATE INDEX staff_access_changes_by_target ON staff_access_changes (target_user_id, changed_at DESC, id DESC)`
  yield* sql`CREATE INDEX staff_access_changes_by_actor ON staff_access_changes (actor_user_id)`
})
