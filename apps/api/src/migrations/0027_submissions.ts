import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE question_reports (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    question_revision_id uuid REFERENCES question_revisions(id),
    oral_revision_id uuid REFERENCES oral_revisions(id),
    knowledge_check_revision_id uuid REFERENCES oral_knowledge_check_revisions(id),
    target_revision_id uuid GENERATED ALWAYS AS (COALESCE(question_revision_id, oral_revision_id, knowledge_check_revision_id)) STORED,
    kind text NOT NULL CHECK (kind IN ('wrong_answer','unclear_content','outdated_legal_basis','explanation_error','language_error','other')),
    comment text CHECK (char_length(comment) <= 2000 AND comment ~ '[^[:space:]]'),
    location text NOT NULL CHECK (location IN ('written_session','oral_session','review','favourites','mock_exam_review','read_only_card','quiz')),
    location_id uuid,
    client_version text NOT NULL CHECK (char_length(client_version) BETWEEN 1 AND 64),
    status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','in_review','resolved','rejected')),
    editor_reply text CHECK (char_length(editor_reply) <= 4000 AND editor_reply ~ '[^[:space:]]'),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now(),
    CHECK (num_nonnulls(question_revision_id, oral_revision_id, knowledge_check_revision_id) = 1),
    CHECK (kind <> 'other' OR comment IS NOT NULL)
  )`
  yield* sql`CREATE TRIGGER question_reports_updated_at BEFORE UPDATE ON question_reports FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE UNIQUE INDEX question_reports_one_open_per_kind ON question_reports (user_id, target_revision_id, kind) WHERE status IN ('received','in_review')`
  yield* sql`CREATE INDEX question_reports_by_author ON question_reports (user_id, created_at DESC, id DESC)`
})
