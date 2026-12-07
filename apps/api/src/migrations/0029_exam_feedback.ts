import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE exam_feedback (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    exam_session_id uuid NOT NULL REFERENCES exam_sessions(id),
    exam_part text NOT NULL CHECK (exam_part IN ('written','oral')),
    declared_result text CHECK (declared_result IN ('passed','failed','pending')),
    difficulty smallint CHECK (difficulty BETWEEN 1 AND 5),
    usefulness smallint CHECK (usefulness BETWEEN 1 AND 5),
    nps_score smallint CHECK (nps_score BETWEEN 0 AND 10),
    opinion text CHECK (char_length(opinion) <= 2000 AND opinion ~ '[^[:space:]]'),
    opinion_quote_consent boolean NOT NULL DEFAULT false,
    suggestions text CHECK (char_length(suggestions) <= 2000 AND suggestions ~ '[^[:space:]]'),
    next_step text NOT NULL DEFAULT 'result' CHECK (next_step IN ('result','difficulty','usefulness','nps','opinion')),
    completed_at timestamptz(3),
    dismissed_at timestamptz(3),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now(),
    UNIQUE (user_id, qualification_path_id, exam_session_id, exam_part)
  )`
  yield* sql`CREATE TRIGGER exam_feedback_updated_at BEFORE UPDATE ON exam_feedback FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
})
