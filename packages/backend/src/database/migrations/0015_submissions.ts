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
  yield* sql`CREATE TABLE recalled_question_sets (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    submission_id uuid NOT NULL,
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
  yield* sql`CREATE UNIQUE INDEX recalled_question_sets_one_per_submission ON recalled_question_sets (user_id, submission_id)`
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
  yield* sql`CREATE TABLE app_reports (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    submission_id uuid NOT NULL,
    category text NOT NULL CHECK (category IN ('bug','idea','other')),
    text text NOT NULL CHECK (char_length(text) <= 2000 AND text ~ '[^[:space:]]'),
    page_url text NOT NULL CHECK (char_length(page_url) <= 2048 AND page_url ~ '^https?://[^[:space:]]+$'),
    client_version text NOT NULL CHECK (char_length(client_version) BETWEEN 1 AND 64),
    status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','in_review','resolved','rejected')),
    editor_reply text CHECK (char_length(editor_reply) <= 4000 AND editor_reply ~ '[^[:space:]]'),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER app_reports_updated_at BEFORE UPDATE ON app_reports FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE UNIQUE INDEX app_reports_one_per_submission ON app_reports (user_id, submission_id)`
  yield* sql`CREATE INDEX app_reports_by_author ON app_reports (user_id, created_at DESC, id DESC)`
  yield* sql`CREATE TABLE submission_redactions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    item_id uuid NOT NULL,
    type text NOT NULL,
    source_id uuid NOT NULL,
    field text NOT NULL CHECK (field IN ('comment','note','text')),
    position smallint NOT NULL,
    original text NOT NULL,
    actor_id uuid REFERENCES users ON DELETE SET NULL,
    expires_at timestamptz(3) NOT NULL,
    UNIQUE (source_id,field,position)
  )`
  yield* sql`CREATE INDEX submission_redactions_item ON submission_redactions(item_id)`
  yield* sql`CREATE INDEX submission_redactions_expiry ON submission_redactions(expires_at)`
  yield* sql`CREATE INDEX submission_redactions_by_actor ON submission_redactions (actor_id)`
  yield* sql`ALTER TABLE oral_question_regional_links ADD FOREIGN KEY (recalled_question_set_id) REFERENCES recalled_question_sets(id) ON DELETE SET NULL`
  yield* sql`CREATE FUNCTION release_recalled_set_links() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      DELETE FROM oral_question_regional_links AS link
      WHERE link.recalled_question_set_id = OLD.id AND EXISTS (
        SELECT 1 FROM oral_question_regional_links AS kept
        WHERE kept.question_id = link.question_id AND kept.district_chamber_id = link.district_chamber_id
          AND kept.exam_session_id IS NOT DISTINCT FROM link.exam_session_id
          AND kept.source_kind IS NOT DISTINCT FROM link.source_kind AND kept.recalled_question_set_id IS NULL
      );
      UPDATE oral_question_regional_links SET recalled_question_set_id = NULL WHERE recalled_question_set_id = OLD.id;
      RETURN OLD;
    END;
  $$`
  yield* sql`CREATE TRIGGER recalled_question_set_release_links BEFORE DELETE ON recalled_question_sets FOR EACH ROW EXECUTE FUNCTION release_recalled_set_links()`
})
