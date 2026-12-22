import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE material_updates (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    run_id uuid NOT NULL,
    changes_from timestamptz(3) NOT NULL,
    changes_until timestamptz(3) NOT NULL CHECK (changes_until >= changes_from),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    UNIQUE (qualification_path_id, run_id)
  )`
  yield* sql`CREATE INDEX material_updates_latest_by_path ON material_updates (qualification_path_id, changes_until DESC)`
  yield* sql`CREATE TABLE material_update_written_questions (
    material_update_id uuid NOT NULL REFERENCES material_updates(id),
    question_id uuid NOT NULL REFERENCES written_questions(id),
    change text NOT NULL CHECK (change IN ('updated','new','withdrawn')),
    PRIMARY KEY (material_update_id, question_id),
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TABLE material_update_oral_questions (
    material_update_id uuid NOT NULL REFERENCES material_updates(id),
    question_id uuid NOT NULL REFERENCES oral_questions(id),
    change text NOT NULL CHECK (change IN ('updated','new','withdrawn')),
    PRIMARY KEY (material_update_id, question_id),
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
})
