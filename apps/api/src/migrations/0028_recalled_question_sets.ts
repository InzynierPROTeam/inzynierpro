import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE recalled_question_sets (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    exam_session_id uuid NOT NULL REFERENCES exam_sessions(id),
    district_chamber_id uuid REFERENCES district_chambers(id),
    exam_part text NOT NULL CHECK (exam_part IN ('written','oral')),
    exam_date timestamptz(3),
    status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','in_review','resolved','rejected')),
    editor_reply text CHECK (char_length(editor_reply) <= 4000 AND editor_reply ~ '[^[:space:]]'),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER recalled_question_sets_updated_at BEFORE UPDATE ON recalled_question_sets FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE INDEX recalled_question_sets_by_author ON recalled_question_sets (user_id, created_at DESC, id DESC)`
  yield* sql`CREATE TABLE recalled_questions (
    recalled_question_set_id uuid NOT NULL REFERENCES recalled_question_sets(id) ON DELETE CASCADE,
    position smallint NOT NULL CHECK (position BETWEEN 1 AND 20),
    text text NOT NULL CHECK (char_length(text) <= 2000 AND text ~ '[^[:space:]]'),
    wording_certainty text NOT NULL CHECK (wording_certainty IN ('verbatim','meaning_certain','unsure')),
    note text CHECK (char_length(note) <= 1000 AND note ~ '[^[:space:]]'),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    PRIMARY KEY (recalled_question_set_id, position)
  )`
})
