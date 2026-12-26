import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE user_qualification_paths (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    access_scope text NOT NULL CHECK (access_scope IN ('written', 'oral', 'both')),
    district_chamber_id uuid REFERENCES district_chambers(id),
    version integer NOT NULL DEFAULT 1 CHECK (version > 0),
    archived_at timestamptz(3), created_at timestamptz(3) NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, qualification_path_id),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER user_qualification_paths_updated_at BEFORE UPDATE ON user_qualification_paths FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE user_exam_goals (
    user_id uuid NOT NULL, qualification_path_id uuid NOT NULL,
    version integer NOT NULL CHECK (version > 0), exam_session_id uuid NOT NULL REFERENCES exam_sessions(id),
    access_scope_at_change text NOT NULL CHECK (access_scope_at_change IN ('written', 'oral', 'both')), oral_exam_date timestamptz(3),
    created_at timestamptz(3) NOT NULL DEFAULT now(), PRIMARY KEY (user_id, qualification_path_id, version),
    FOREIGN KEY (user_id, qualification_path_id) REFERENCES user_qualification_paths(user_id, qualification_path_id) ON DELETE CASCADE
  )`
  yield* sql`CREATE INDEX user_qualification_paths_updated_at_idx ON user_qualification_paths (user_id, updated_at DESC, qualification_path_id)`
  yield* sql`CREATE INDEX user_qualification_paths_active_by_path ON user_qualification_paths (qualification_path_id, user_id) WHERE archived_at IS NULL`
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
  yield* sql`CREATE FUNCTION require_district_chamber_of_path() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NEW.district_chamber_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM qualification_paths p
        JOIN specializations s ON s.id = p.specialization_id
        JOIN district_chambers d ON d.general_chamber_id = s.general_chamber_id
        WHERE p.id = NEW.qualification_path_id AND d.id = NEW.district_chamber_id
      ) THEN
        RAISE EXCEPTION USING ERRCODE = 'check_violation', CONSTRAINT = TG_NAME,
          MESSAGE = 'The district chamber is outside the general chamber of the path';
      END IF;
      RETURN NEW;
    END
  $$`
  yield* sql`CREATE FUNCTION require_exam_session_of_path() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM qualification_paths p
        JOIN specializations s ON s.id = p.specialization_id
        JOIN exam_sessions e ON e.general_chamber_id = s.general_chamber_id
        WHERE p.id = NEW.qualification_path_id AND e.id = NEW.exam_session_id
      ) THEN
        RAISE EXCEPTION USING ERRCODE = 'check_violation', CONSTRAINT = TG_NAME,
          MESSAGE = 'The exam session is outside the general chamber of the path';
      END IF;
      RETURN NEW;
    END
  $$`
  yield* sql`CREATE TRIGGER user_qualification_paths_chamber BEFORE INSERT OR UPDATE OF qualification_path_id, district_chamber_id ON user_qualification_paths FOR EACH ROW EXECUTE FUNCTION require_district_chamber_of_path()`
  yield* sql`CREATE TRIGGER user_exam_goals_chamber BEFORE INSERT OR UPDATE OF qualification_path_id, exam_session_id ON user_exam_goals FOR EACH ROW EXECUTE FUNCTION require_exam_session_of_path()`
  yield* sql`CREATE FUNCTION refuse_chamber_move() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      RAISE EXCEPTION USING ERRCODE = 'check_violation', CONSTRAINT = TG_NAME,
        MESSAGE = 'The general chamber of a catalogue entry cannot change';
    END
  $$`
  yield* sql`CREATE TRIGGER district_chambers_chamber_fixed BEFORE UPDATE OF general_chamber_id ON district_chambers FOR EACH ROW WHEN (OLD.general_chamber_id IS DISTINCT FROM NEW.general_chamber_id) EXECUTE FUNCTION refuse_chamber_move()`
  yield* sql`CREATE TRIGGER exam_sessions_chamber_fixed BEFORE UPDATE OF general_chamber_id ON exam_sessions FOR EACH ROW WHEN (OLD.general_chamber_id IS DISTINCT FROM NEW.general_chamber_id) EXECUTE FUNCTION refuse_chamber_move()`
  yield* sql`CREATE TRIGGER specializations_chamber_fixed BEFORE UPDATE OF general_chamber_id ON specializations FOR EACH ROW WHEN (OLD.general_chamber_id IS DISTINCT FROM NEW.general_chamber_id) EXECUTE FUNCTION refuse_chamber_move()`
  yield* sql`CREATE TRIGGER qualification_paths_chamber_fixed BEFORE UPDATE OF specialization_id ON qualification_paths FOR EACH ROW WHEN (OLD.specialization_id IS DISTINCT FROM NEW.specialization_id) EXECUTE FUNCTION refuse_chamber_move()`
  yield* sql`CREATE TRIGGER user_qualification_checklists_chamber BEFORE INSERT OR UPDATE OF qualification_path_id, exam_session_id ON user_qualification_checklists FOR EACH ROW EXECUTE FUNCTION require_exam_session_of_path()`
})
