import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`ALTER TABLE process_stages ADD CONSTRAINT process_stages_chamber UNIQUE (id, general_chamber_id)`
  yield* sql`CREATE TABLE checklist_items (
    id uuid PRIMARY KEY DEFAULT uuidv7(), general_chamber_id uuid NOT NULL REFERENCES general_chambers(id),
    stage_id uuid, text text NOT NULL, sort_order integer NOT NULL, carries_over boolean NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now(),
    FOREIGN KEY (stage_id, general_chamber_id) REFERENCES process_stages(id, general_chamber_id),
    UNIQUE (general_chamber_id, sort_order)
  )`
  yield* sql`CREATE TRIGGER checklist_items_updated_at BEFORE UPDATE ON checklist_items FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE user_qualification_checklists (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id uuid NOT NULL, qualification_path_id uuid NOT NULL,
    sequence integer NOT NULL CHECK (sequence > 0),
    exam_session_id uuid NOT NULL REFERENCES exam_sessions(id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    FOREIGN KEY (user_id, qualification_path_id) REFERENCES user_qualification_paths(user_id, qualification_path_id) ON DELETE CASCADE,
    UNIQUE (user_id, qualification_path_id, sequence),
    UNIQUE (id, user_id, qualification_path_id)
  )`
  yield* sql`CREATE TABLE user_qualification_checklist_marks (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    checklist_id uuid NOT NULL, user_id uuid NOT NULL, qualification_path_id uuid NOT NULL,
    item_id uuid NOT NULL REFERENCES checklist_items(id),
    is_ticked boolean NOT NULL, changed_at timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    FOREIGN KEY (checklist_id, user_id, qualification_path_id) REFERENCES user_qualification_checklists(id, user_id, qualification_path_id) ON DELETE CASCADE
  )`
  yield* sql`CREATE INDEX user_qualification_checklist_marks_item ON user_qualification_checklist_marks (checklist_id, item_id, id)`
})
