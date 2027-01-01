import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE written_questions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    document_id uuid NOT NULL REFERENCES reference_documents(id),
    current_revision_id uuid,
    UNIQUE (id, document_id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER written_questions_updated_at BEFORE UPDATE ON written_questions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE question_revisions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    question_id uuid NOT NULL REFERENCES written_questions(id),
    body text NOT NULL CHECK (length(body) > 0),
    classification jsonb CHECK (jsonb_typeof(classification)='object'),
    explanation jsonb NOT NULL CHECK (jsonb_typeof(explanation)='object'),
    published_at timestamptz(3),
    withdrawn_at timestamptz(3),
    withdrawal_reason text CHECK (length(withdrawal_reason) > 0),
    change_kind text CHECK (change_kind IN ('initial','cosmetic','substantive')),
    substantive_revision_id uuid,
    draft_version integer NOT NULL DEFAULT 1 CHECK (draft_version > 0),
    author_id uuid REFERENCES users(id) ON DELETE SET NULL,
    origin text NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual','recalled','mcp')),
    review_history jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(review_history)='array'),
    review_blocker text,
    review jsonb CHECK (jsonb_typeof(review)='object'),
    reviewed_by uuid REFERENCES users(id) ON DELETE SET NULL,
    claimed_by uuid REFERENCES users(id) ON DELETE SET NULL,
    claim_client text,
    claim_until timestamptz(3),
    verified_at timestamptz(3),
    verified_by uuid REFERENCES users(id) ON DELETE SET NULL,
    verification_reasoning text CHECK (length(verification_reasoning) > 0),
    CHECK (verified_at IS NOT NULL OR (verified_by IS NULL AND verification_reasoning IS NULL)),
    CHECK ((change_kind='cosmetic') = (substantive_revision_id<>id)),
    CHECK ((change_kind IS NULL) = (substantive_revision_id IS NULL)),
    CHECK (published_at IS NULL OR change_kind IS NOT NULL),
    CHECK ((withdrawn_at IS NULL) = (withdrawal_reason IS NULL)),
    CHECK (withdrawn_at IS NULL OR published_at IS NOT NULL),
    UNIQUE (question_id, id),
    FOREIGN KEY (question_id, substantive_revision_id) REFERENCES question_revisions(question_id, id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`ALTER TABLE written_questions ADD CONSTRAINT written_questions_current_revision_fk
    FOREIGN KEY (id, current_revision_id) REFERENCES question_revisions(question_id, id)`
  yield* sql`CREATE UNIQUE INDEX question_revisions_one_draft ON question_revisions (question_id) WHERE published_at IS NULL`
  yield* sql`CREATE TRIGGER question_revisions_updated_at BEFORE UPDATE ON question_revisions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE INDEX written_questions_by_document ON written_questions (document_id)`
  yield* sql`CREATE INDEX question_revisions_by_author ON question_revisions (author_id)`
  yield* sql`CREATE INDEX question_revisions_by_verifier ON question_revisions (verified_by)`
  yield* sql`CREATE TABLE path_questions (
    qualification_path_id uuid NOT NULL,
    document_id uuid NOT NULL,
    question_id uuid NOT NULL,
    PRIMARY KEY (qualification_path_id, question_id),
    FOREIGN KEY (qualification_path_id, document_id) REFERENCES path_documents(qualification_path_id, document_id),
    FOREIGN KEY (question_id, document_id) REFERENCES written_questions(id, document_id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER path_questions_updated_at BEFORE UPDATE ON path_questions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE INDEX path_questions_by_question ON path_questions (question_id)`
  yield* sql`CREATE TABLE question_answers (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    question_revision_id uuid NOT NULL REFERENCES question_revisions(id) ON DELETE CASCADE,
    text text NOT NULL CHECK (length(text)>0),
    is_correct boolean NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now(),
    UNIQUE (question_revision_id, id)
  )`
  yield* sql`CREATE INDEX question_answers_revision_created_at_id_idx ON question_answers (question_revision_id,created_at,id)`
  yield* sql`CREATE UNIQUE INDEX question_answers_one_correct_per_revision ON question_answers (question_revision_id) WHERE is_correct`
  yield* sql`CREATE TRIGGER question_answers_updated_at BEFORE UPDATE ON question_answers FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE FUNCTION protect_question_answer() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      parent_id uuid;
      publication timestamptz;
    BEGIN
      IF TG_OP='INSERT' THEN parent_id=NEW.question_revision_id;
      ELSE parent_id=OLD.question_revision_id; END IF;
      SELECT published_at INTO publication FROM question_revisions WHERE id=parent_id FOR UPDATE;
      IF publication IS NOT NULL THEN
        RAISE EXCEPTION 'Answers of published question revisions are immutable';
      END IF;
      IF TG_OP='UPDATE' AND NEW.question_revision_id IS DISTINCT FROM OLD.question_revision_id THEN
        RAISE EXCEPTION 'Question answer ownership cannot change';
      END IF;
      IF TG_OP='DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END;
  $$`
  yield* sql`CREATE TRIGGER question_answer_immutable BEFORE INSERT OR UPDATE OR DELETE ON question_answers FOR EACH ROW EXECUTE FUNCTION protect_question_answer()`
  yield* sql`CREATE FUNCTION protect_published_question_revision() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      answer_count integer;
      correct_count integer;
    BEGIN
      IF TG_OP='DELETE' THEN
        IF OLD.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published question revisions are immutable'; END IF;
        RETURN OLD;
      END IF;
      IF TG_OP='UPDATE' AND OLD.published_at IS NOT NULL AND
        ((to_jsonb(NEW) - 'withdrawn_at' - 'withdrawal_reason' - 'author_id' - 'verified_by' - 'reviewed_by' - 'claimed_by' - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'withdrawn_at' - 'withdrawal_reason' - 'author_id' - 'verified_by' - 'reviewed_by' - 'claimed_by' - 'updated_at')
        OR (NEW.author_id IS NOT NULL AND NEW.author_id IS DISTINCT FROM OLD.author_id)
        OR (NEW.reviewed_by IS NOT NULL AND NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by)
        OR (NEW.claimed_by IS NOT NULL AND NEW.claimed_by IS DISTINCT FROM OLD.claimed_by)
        OR (NEW.verified_by IS NOT NULL AND NEW.verified_by IS DISTINCT FROM OLD.verified_by)) THEN
        RAISE EXCEPTION 'Published question revisions are immutable';
      END IF;
      IF TG_OP='UPDATE' AND OLD.withdrawn_at IS NOT NULL AND
        (NEW.withdrawn_at,NEW.withdrawal_reason) IS DISTINCT FROM (OLD.withdrawn_at,OLD.withdrawal_reason) THEN
        RAISE EXCEPTION 'Question revision withdrawals are final';
      END IF;
      IF NEW.published_at IS NOT NULL AND (TG_OP='INSERT' OR OLD.published_at IS NULL) THEN
        SELECT count(*),count(*) FILTER (WHERE is_correct) INTO answer_count,correct_count FROM question_answers WHERE question_revision_id=NEW.id;
        IF answer_count<>3 OR correct_count<>1 THEN RAISE EXCEPTION 'Published questions require three answers and exactly one correct answer'; END IF;
      END IF;
      RETURN NEW;
    END;
  $$`
  yield* sql`CREATE TRIGGER question_revision_immutable BEFORE INSERT OR UPDATE OR DELETE ON question_revisions FOR EACH ROW EXECUTE FUNCTION protect_published_question_revision()`
  yield* sql`CREATE TABLE written_question_path_changes (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    question_id uuid NOT NULL REFERENCES written_questions(id) ON DELETE CASCADE,
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
    change text NOT NULL CHECK (change IN ('added','removed')),
    changed_at timestamptz(3) NOT NULL
  )`
  yield* sql`CREATE INDEX written_question_path_changes_by_question ON written_question_path_changes (question_id, changed_at DESC, id DESC)`
  yield* sql`CREATE INDEX written_question_path_changes_by_actor ON written_question_path_changes (actor_id)`
  yield* sql`CREATE TABLE oral_question_categories (
    kind text NOT NULL DEFAULT 'topic' CHECK (kind IN ('topic','document')),
    document_id uuid UNIQUE REFERENCES reference_documents(id),
    CHECK ((kind = 'document') = (document_id IS NOT NULL)),
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    name text NOT NULL CHECK (length(name) > 0),
    description text CHECK (length(description) > 0),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER oral_question_categories_updated_at BEFORE UPDATE ON oral_question_categories FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE oral_subcategories (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    category_id uuid NOT NULL REFERENCES oral_question_categories(id),
    name text NOT NULL CHECK (length(trim(name)) > 0),
    position integer NOT NULL CHECK (position > 0),
    UNIQUE (category_id, position) DEFERRABLE INITIALLY DEFERRED,
    UNIQUE (category_id, id)
  )`
  yield* sql`CREATE TABLE oral_questions (
    subcategory_id uuid,
    FOREIGN KEY (category_id, subcategory_id) REFERENCES oral_subcategories(category_id, id),
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    category_id uuid NOT NULL REFERENCES oral_question_categories(id),
    category_position integer NOT NULL CHECK (category_position > 0),
    current_revision_id uuid,
    UNIQUE (category_id, category_position) DEFERRABLE INITIALLY DEFERRED,
    UNIQUE (id, category_id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER oral_questions_updated_at BEFORE UPDATE ON oral_questions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE oral_revisions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    question_id uuid NOT NULL REFERENCES oral_questions(id),
    body jsonb NOT NULL CHECK (jsonb_typeof(body)='object'),
    body_text text NOT NULL,
    classification jsonb CHECK (jsonb_typeof(classification)='object'),
    expansion jsonb CHECK (jsonb_typeof(expansion)='object'),
    answer jsonb NOT NULL CHECK (jsonb_typeof(answer)='object'),
    published_at timestamptz(3),
    withdrawn_at timestamptz(3),
    withdrawal_reason text CHECK (length(withdrawal_reason) > 0),
    change_kind text CHECK (change_kind IN ('initial','cosmetic','substantive')),
    substantive_revision_id uuid NOT NULL,
    CHECK ((change_kind='cosmetic') = (substantive_revision_id<>id)),
    CHECK (published_at IS NULL OR change_kind IS NOT NULL),
    CHECK ((withdrawn_at IS NULL) = (withdrawal_reason IS NULL)),
    CHECK (withdrawn_at IS NULL OR published_at IS NOT NULL),
    UNIQUE (question_id, id),
    FOREIGN KEY (question_id, substantive_revision_id) REFERENCES oral_revisions(question_id, id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now(),
    draft_version integer NOT NULL DEFAULT 1 CHECK (draft_version > 0),
    author_id uuid REFERENCES users(id) ON DELETE SET NULL,
    origin text NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual','recalled','mcp')),
    review_history jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(review_history)='array'),
    review_blocker text,
    review jsonb CHECK (jsonb_typeof(review)='object'),
    reviewed_by uuid REFERENCES users(id) ON DELETE SET NULL,
    claimed_by uuid REFERENCES users(id) ON DELETE SET NULL,
    claim_client text,
    claim_until timestamptz(3),
    verified_at timestamptz(3),
    verified_by uuid REFERENCES users(id) ON DELETE SET NULL,
    verification_reasoning text CHECK (length(verification_reasoning) > 0),
    CHECK (verified_at IS NOT NULL OR (verified_by IS NULL AND verification_reasoning IS NULL))
  )`
  yield* sql`ALTER TABLE oral_questions ADD CONSTRAINT oral_questions_current_revision_fk
    FOREIGN KEY (id, current_revision_id) REFERENCES oral_revisions(question_id, id)`
  yield* sql`CREATE TRIGGER oral_revisions_updated_at BEFORE UPDATE ON oral_revisions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE UNIQUE INDEX oral_revisions_one_draft ON oral_revisions (question_id) WHERE published_at IS NULL`
  yield* sql`CREATE INDEX oral_revisions_by_author ON oral_revisions (author_id)`
  yield* sql`CREATE INDEX oral_revisions_by_verifier ON oral_revisions (verified_by)`
  yield* sql`CREATE TABLE path_oral_categories (
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    category_id uuid NOT NULL REFERENCES oral_question_categories(id),
    position integer NOT NULL CHECK (position > 0),
    PRIMARY KEY (qualification_path_id, category_id),
    CONSTRAINT path_oral_categories_position_key UNIQUE (qualification_path_id, position) DEFERRABLE INITIALLY DEFERRED,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER path_oral_categories_updated_at BEFORE UPDATE ON path_oral_categories FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE INDEX path_oral_categories_by_category ON path_oral_categories (category_id)`
  yield* sql`CREATE TABLE path_oral_questions (
    qualification_path_id uuid NOT NULL,
    category_id uuid NOT NULL,
    question_id uuid NOT NULL,
    PRIMARY KEY (qualification_path_id, question_id),
    FOREIGN KEY (qualification_path_id, category_id) REFERENCES path_oral_categories(qualification_path_id, category_id),
    FOREIGN KEY (question_id, category_id) REFERENCES oral_questions(id, category_id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER path_oral_questions_updated_at BEFORE UPDATE ON path_oral_questions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE INDEX path_oral_questions_by_question ON path_oral_questions (question_id)`
  yield* sql`CREATE TABLE oral_question_regional_links (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    question_id uuid NOT NULL REFERENCES oral_questions(id),
    district_chamber_id uuid NOT NULL REFERENCES district_chambers(id),
    source_kind text CHECK (source_kind IN ('recollection','official')),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    exam_session_id uuid REFERENCES exam_sessions(id),
    recalled_question_set_id uuid,
    UNIQUE NULLS NOT DISTINCT (question_id, district_chamber_id, source_kind, recalled_question_set_id, exam_session_id)
  )`
  yield* sql`CREATE INDEX oral_question_regional_links_chamber_question ON oral_question_regional_links (district_chamber_id, question_id)`
  yield* sql`CREATE FUNCTION protect_published_oral_revision() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP='DELETE' THEN
        IF OLD.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published oral revisions are immutable'; END IF;
        RETURN OLD;
      END IF;
      IF OLD.published_at IS NOT NULL AND
        ((to_jsonb(NEW) - 'withdrawn_at' - 'withdrawal_reason' - 'author_id' - 'verified_by' - 'reviewed_by' - 'claimed_by' - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'withdrawn_at' - 'withdrawal_reason' - 'author_id' - 'verified_by' - 'reviewed_by' - 'claimed_by' - 'updated_at')
         OR (NEW.author_id IS NOT NULL AND NEW.author_id IS DISTINCT FROM OLD.author_id)
          OR (NEW.reviewed_by IS NOT NULL AND NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by)
         OR (NEW.claimed_by IS NOT NULL AND NEW.claimed_by IS DISTINCT FROM OLD.claimed_by)
        OR (NEW.verified_by IS NOT NULL AND NEW.verified_by IS DISTINCT FROM OLD.verified_by)) THEN
        RAISE EXCEPTION 'Published oral revisions are immutable';
      END IF;
      IF OLD.withdrawn_at IS NOT NULL AND
        (NEW.withdrawn_at,NEW.withdrawal_reason) IS DISTINCT FROM (OLD.withdrawn_at,OLD.withdrawal_reason) THEN
        RAISE EXCEPTION 'Oral revision withdrawals are final';
      END IF;
      RETURN NEW;
    END;
  $$`
  yield* sql`CREATE TRIGGER oral_revision_immutable BEFORE UPDATE OR DELETE ON oral_revisions FOR EACH ROW EXECUTE FUNCTION protect_published_oral_revision()`
  yield* sql`CREATE TABLE oral_question_structure_changes (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    question_id uuid NOT NULL REFERENCES oral_questions(id) ON DELETE CASCADE,
    actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
    changed_at timestamptz(3) NOT NULL,
    kind text NOT NULL CHECK (kind IN ('path_added','path_removed','chamber_added','chamber_removed','reordered')),
    label text,
    previous_position integer,
    position integer,
    CHECK (
      (kind = 'reordered' AND label IS NULL AND previous_position > 0 AND position > 0
       AND previous_position IS NOT NULL AND position IS NOT NULL)
      OR (kind <> 'reordered' AND label IS NOT NULL AND previous_position IS NULL AND position IS NULL)
    )
  )`
  yield* sql`CREATE INDEX oral_question_structure_changes_by_question ON oral_question_structure_changes (question_id, changed_at DESC, id DESC)`
  yield* sql`CREATE INDEX oral_question_structure_changes_by_actor ON oral_question_structure_changes (actor_id)`
  yield* sql`CREATE TABLE oral_knowledge_checks (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    question_id uuid NOT NULL REFERENCES oral_questions(id),
    current_revision_id uuid,
    UNIQUE (id, question_id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER oral_knowledge_checks_updated_at BEFORE UPDATE ON oral_knowledge_checks FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE INDEX oral_knowledge_checks_by_question ON oral_knowledge_checks (question_id, created_at, id)`
  yield* sql`CREATE TABLE oral_knowledge_check_revisions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    knowledge_check_id uuid NOT NULL,
    question_id uuid NOT NULL,
    oral_revision_id uuid NOT NULL,
    format text NOT NULL CHECK (format IN ('single_choice','true_false','multiple_choice')),
    prompt text NOT NULL CHECK (length(prompt) > 0),
    explanation jsonb NOT NULL CHECK (jsonb_typeof(explanation)='object'),
    published_at timestamptz(3),
    UNIQUE (knowledge_check_id, id),
    FOREIGN KEY (knowledge_check_id, question_id) REFERENCES oral_knowledge_checks(id, question_id),
    FOREIGN KEY (question_id, oral_revision_id) REFERENCES oral_revisions(question_id, id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now(),
    draft_version integer NOT NULL DEFAULT 1 CHECK (draft_version > 0),
    author_id uuid REFERENCES users(id) ON DELETE SET NULL,
    origin text NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual','recalled','mcp')),
    withdrawn_at timestamptz(3),
    withdrawal_reason text CHECK (length(withdrawal_reason) > 0),
    CHECK ((withdrawn_at IS NULL) = (withdrawal_reason IS NULL)),
    CHECK (withdrawn_at IS NULL OR published_at IS NOT NULL)
  )`
  yield* sql`CREATE INDEX oral_knowledge_check_revisions_oral_revision ON oral_knowledge_check_revisions (oral_revision_id)`
  yield* sql`CREATE INDEX oral_knowledge_check_revisions_by_author ON oral_knowledge_check_revisions (author_id)`
  yield* sql`CREATE UNIQUE INDEX oral_knowledge_check_revisions_one_draft ON oral_knowledge_check_revisions (knowledge_check_id) WHERE published_at IS NULL`
  yield* sql`ALTER TABLE oral_knowledge_checks ADD CONSTRAINT oral_knowledge_checks_current_revision_fk
    FOREIGN KEY (id, current_revision_id) REFERENCES oral_knowledge_check_revisions(knowledge_check_id, id)`
  yield* sql`CREATE TRIGGER oral_knowledge_check_revisions_updated_at BEFORE UPDATE ON oral_knowledge_check_revisions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE oral_knowledge_check_options (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    knowledge_check_revision_id uuid NOT NULL REFERENCES oral_knowledge_check_revisions(id) ON DELETE CASCADE,
    option_position smallint NOT NULL CHECK (option_position > 0),
    text text NOT NULL CHECK (length(text) > 0),
    is_correct boolean NOT NULL,
    UNIQUE (knowledge_check_revision_id, option_position),
    UNIQUE (knowledge_check_revision_id, id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER oral_knowledge_check_options_updated_at BEFORE UPDATE ON oral_knowledge_check_options FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE FUNCTION protect_oral_knowledge_check_option() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      parent_id uuid;
      publication timestamptz;
    BEGIN
      IF TG_OP='INSERT' THEN parent_id=NEW.knowledge_check_revision_id;
      ELSE parent_id=OLD.knowledge_check_revision_id; END IF;
      SELECT published_at INTO publication FROM oral_knowledge_check_revisions WHERE id=parent_id FOR UPDATE;
      IF publication IS NOT NULL THEN
        RAISE EXCEPTION 'Options of published knowledge check revisions are immutable';
      END IF;
      IF TG_OP='UPDATE' AND NEW.knowledge_check_revision_id IS DISTINCT FROM OLD.knowledge_check_revision_id THEN
        RAISE EXCEPTION 'Knowledge check option ownership cannot change';
      END IF;
      IF TG_OP='DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END;
  $$`
  yield* sql`CREATE TRIGGER oral_knowledge_check_option_immutable BEFORE INSERT OR UPDATE OR DELETE ON oral_knowledge_check_options FOR EACH ROW EXECUTE FUNCTION protect_oral_knowledge_check_option()`
  yield* sql`CREATE FUNCTION protect_published_oral_knowledge_check_revision() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      option_count integer;
      correct_count integer;
    BEGIN
      IF TG_OP='DELETE' THEN
        IF OLD.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published knowledge check revisions are immutable'; END IF;
        RETURN OLD;
      END IF;
      IF TG_OP='UPDATE' AND OLD.published_at IS NOT NULL THEN
        IF (to_jsonb(NEW) - 'withdrawn_at' - 'withdrawal_reason' - 'author_id' - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'withdrawn_at' - 'withdrawal_reason' - 'author_id' - 'updated_at')
          OR (NEW.author_id IS NOT NULL AND NEW.author_id IS DISTINCT FROM OLD.author_id) THEN
          RAISE EXCEPTION 'Published knowledge check revisions are immutable';
        END IF;
        IF OLD.withdrawn_at IS NOT NULL AND
          (NEW.withdrawn_at,NEW.withdrawal_reason) IS DISTINCT FROM (OLD.withdrawn_at,OLD.withdrawal_reason) THEN
          RAISE EXCEPTION 'Knowledge check withdrawals are final';
        END IF;
      END IF;
      IF NEW.published_at IS NOT NULL AND (TG_OP='INSERT' OR OLD.published_at IS NULL) THEN
        SELECT count(*),count(*) FILTER (WHERE is_correct) INTO option_count,correct_count
          FROM oral_knowledge_check_options WHERE knowledge_check_revision_id=NEW.id;
        IF NEW.format='true_false' AND (option_count<>2 OR correct_count<>1) THEN
          RAISE EXCEPTION 'Published true/false checks require two options and exactly one correct option';
        END IF;
        IF NEW.format='single_choice' AND (option_count<>3 OR correct_count<>1) THEN
          RAISE EXCEPTION 'Published single-choice checks require three options and exactly one correct option';
        END IF;
        IF NEW.format='multiple_choice' AND (option_count<>4 OR correct_count<1) THEN
          RAISE EXCEPTION 'Published multiple-choice checks require four options and at least one correct option';
        END IF;
      END IF;
      RETURN NEW;
    END;
  $$`
  yield* sql`CREATE TRIGGER oral_knowledge_check_revision_immutable BEFORE INSERT OR UPDATE OR DELETE ON oral_knowledge_check_revisions FOR EACH ROW EXECUTE FUNCTION protect_published_oral_knowledge_check_revision()`
  yield* sql`CREATE TABLE question_references (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    written_revision_id uuid REFERENCES question_revisions(id),
    oral_revision_id uuid REFERENCES oral_revisions(id),
    position integer NOT NULL CHECK (position > 0),
    document_id uuid NOT NULL REFERENCES reference_documents(id),
    address text CHECK (address ~ '^[a-z]+:[0-9a-z]+(_[1-9][0-9]*)?(/[a-z]+:[0-9a-z]+(_[1-9][0-9]*)?)*$'),
    pdf_page integer CHECK (pdf_page > 0),
    kind text NOT NULL CHECK (kind IN ('direct_basis','aid','topic')),
    is_critical boolean NOT NULL DEFAULT false,
    verified_edition_id uuid,
    verification_reasoning text CHECK (length(verification_reasoning) > 0),
    CHECK ((verified_edition_id IS NULL) = (verification_reasoning IS NULL)),
    CHECK (kind <> 'topic' OR NOT is_critical),
    CHECK (num_nonnulls(written_revision_id, oral_revision_id) = 1),
    CHECK (num_nonnulls(address, pdf_page) <= 1),
    FOREIGN KEY (verified_edition_id, document_id) REFERENCES document_editions(id, document_id),
    UNIQUE (written_revision_id, position),
    UNIQUE (oral_revision_id, position),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX question_references_document_address_idx ON question_references (document_id, address)`
  yield* sql`CREATE TRIGGER question_references_updated_at BEFORE UPDATE ON question_references FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE FUNCTION protect_question_reference() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM question_revisions WHERE published_at IS NOT NULL AND id IN (OLD.written_revision_id, NEW.written_revision_id)
        UNION ALL
        SELECT 1 FROM oral_revisions WHERE published_at IS NOT NULL AND id IN (OLD.oral_revision_id, NEW.oral_revision_id)
      ) THEN
        RAISE EXCEPTION 'References of published question revisions are immutable';
      END IF;
      IF TG_OP='DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END;
  $$`
  yield* sql`CREATE TRIGGER question_reference_immutable BEFORE INSERT OR UPDATE OR DELETE ON question_references FOR EACH ROW EXECUTE FUNCTION protect_question_reference()`
  yield* sql`CREATE VIEW editorial_revisions AS
    SELECT 'written_question' AS type,q.id AS question_id,r.id AS revision_id,
    q.current_revision_id=r.id AS current,r.body AS question_text,NULL::jsonb AS oral_body,r.explanation AS solution
    FROM written_questions q
    JOIN question_revisions r ON r.question_id=q.id AND r.published_at IS NOT NULL
    UNION ALL
    SELECT 'oral_question',q.id,r.id,q.current_revision_id=r.id,r.body_text,r.body,r.answer
    FROM oral_questions q
    JOIN oral_revisions r ON r.question_id=q.id AND r.published_at IS NOT NULL
    UNION ALL
    SELECT 'knowledge_check',q.id,r.id,q.current_revision_id=r.id,r.prompt,NULL,r.explanation
    FROM oral_knowledge_checks q
    JOIN oral_knowledge_check_revisions r ON r.knowledge_check_id=q.id AND r.published_at IS NOT NULL`
  yield* sql`CREATE VIEW question_revision_contents AS
    SELECT 'written_question' AS type,r.question_id,r.id AS revision_id,r.substantive_revision_id,
    r.body AS text,NULL::jsonb AS body,r.explanation AS solution,r.withdrawn_at,r.withdrawal_reason
    FROM question_revisions r
    WHERE r.published_at IS NOT NULL
    UNION ALL
    SELECT 'oral_question',r.question_id,r.id,r.substantive_revision_id,r.body_text,r.body,r.answer,
    r.withdrawn_at,r.withdrawal_reason
    FROM oral_revisions r
    WHERE r.published_at IS NOT NULL
    UNION ALL
    SELECT 'knowledge_check',r.question_id,r.id,r.id,r.prompt,NULL,r.explanation,r.withdrawn_at,
    r.withdrawal_reason
    FROM oral_knowledge_check_revisions r
    WHERE r.published_at IS NOT NULL`
  yield* sql`CREATE VIEW available_written_questions AS
    SELECT a.qualification_path_id,q.id AS question_id,q.document_id,r.id AS revision_id,r.substantive_revision_id
    FROM path_questions a
    JOIN written_questions q ON q.id=a.question_id
    JOIN question_revisions r ON r.id=q.current_revision_id
      AND r.published_at IS NOT NULL AND r.withdrawn_at IS NULL`
  yield* sql`CREATE VIEW available_oral_questions AS
    SELECT a.qualification_path_id,q.id AS question_id,q.category_id,q.category_position,
    r.id AS revision_id,r.substantive_revision_id
    FROM path_oral_questions a
    JOIN oral_questions q ON q.id=a.question_id
    JOIN oral_revisions r ON r.id=q.current_revision_id
      AND r.published_at IS NOT NULL AND r.withdrawn_at IS NULL`
  yield* sql`CREATE VIEW available_knowledge_checks AS
    SELECT q.qualification_path_id,q.question_id,k.id AS knowledge_check_id,r.id AS revision_id
    FROM available_oral_questions q
    JOIN oral_knowledge_checks k ON k.question_id=q.question_id
    JOIN oral_knowledge_check_revisions r ON r.id=k.current_revision_id
      AND r.published_at IS NOT NULL AND r.withdrawn_at IS NULL
    JOIN oral_revisions basis ON basis.id=r.oral_revision_id
      AND basis.substantive_revision_id=q.substantive_revision_id`
  yield* sql`CREATE TABLE content_proposals (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    written_revision_id uuid UNIQUE REFERENCES question_revisions(id) ON DELETE CASCADE,
    oral_revision_id uuid UNIQUE REFERENCES oral_revisions(id) ON DELETE CASCADE,
    check_revision_id uuid UNIQUE REFERENCES oral_knowledge_check_revisions(id) ON DELETE CASCADE,
    author_id uuid REFERENCES users(id) ON DELETE SET NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    guidelines_versions jsonb NOT NULL CHECK (jsonb_array_length(guidelines_versions) > 0),
    item_id uuid NOT NULL,
    basis_revision_id uuid,
    current_basis_revision_id uuid,
    flagged boolean NOT NULL,
    cleared_at timestamptz(3),
    cleared_by uuid REFERENCES users(id) ON DELETE SET NULL,
    CHECK (num_nonnulls(written_revision_id, oral_revision_id, check_revision_id) = 1),
    CHECK ((basis_revision_id IS NULL) = (current_basis_revision_id IS NULL)),
    CHECK (cleared_at IS NULL OR flagged),
    CHECK (cleared_at IS NOT NULL OR cleared_by IS NULL)
  )`
  yield* sql`CREATE INDEX content_proposals_by_author ON content_proposals (author_id)`
  yield* sql`CREATE INDEX content_proposals_by_clearer ON content_proposals (cleared_by)`
  yield* sql`CREATE TABLE content_proposal_sources (
    proposal_id uuid NOT NULL REFERENCES content_proposals(id) ON DELETE CASCADE,
    position integer NOT NULL CHECK (position > 0),
    document_id uuid NOT NULL,
    edition_id uuid NOT NULL,
    current_edition_id uuid NOT NULL,
    address text NOT NULL,
    changed boolean NOT NULL,
    PRIMARY KEY (proposal_id, position),
    FOREIGN KEY (edition_id, document_id) REFERENCES document_editions(id, document_id),
    FOREIGN KEY (current_edition_id, document_id) REFERENCES document_editions(id, document_id)
  )`
  yield* sql`CREATE TABLE image_requests (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    proposal jsonb NOT NULL,
    status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','confirmed','rejected','cancelled','fulfilled')),
    requested_by uuid REFERENCES users(id) ON DELETE SET NULL,
    request_client text,
    decided_by uuid REFERENCES users(id) ON DELETE SET NULL,
    decision_client text,
    decision_reason text,
    asset_id uuid REFERENCES stored_files(id),
    draft_id uuid,
    CHECK (status NOT IN ('confirmed','rejected') OR length(trim(coalesce(decision_reason,''))) > 0),
    CHECK ((status='fulfilled') = (asset_id IS NOT NULL AND draft_id IS NOT NULL))
  )`
  yield* sql`CREATE UNIQUE INDEX image_requests_open ON image_requests
    (((proposal->>'questionId')::uuid), (proposal->>'field'), (lower(coalesce(proposal->>'checkId',''))))
    WHERE status IN ('proposed','confirmed')`
  yield* sql`CREATE TABLE image_request_history (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    request_id uuid NOT NULL REFERENCES image_requests(id),
    status text NOT NULL,
    actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
    client_id text,
    reason text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE FUNCTION record_image_request() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      INSERT INTO image_request_history (request_id,status,actor_id,client_id,reason)
      VALUES (NEW.id, NEW.status,
        CASE WHEN NEW.status='proposed' THEN NEW.requested_by ELSE NEW.decided_by END,
        CASE WHEN NEW.status='proposed' THEN NEW.request_client ELSE NEW.decision_client END,
        NEW.decision_reason);
      RETURN NEW;
    END $$`
  yield* sql`CREATE TRIGGER image_request_history AFTER INSERT OR UPDATE OF status ON image_requests
    FOR EACH ROW EXECUTE FUNCTION record_image_request()`
  yield* sql`CREATE FUNCTION cancel_image_requests() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      target_stays boolean;
    BEGIN
      IF TG_OP='UPDATE' AND (OLD.withdrawn_at IS NOT NULL OR NEW.withdrawn_at IS NULL) THEN
        RETURN NEW;
      END IF;
      IF TG_OP='DELETE' THEN
        CASE TG_TABLE_NAME
          WHEN 'question_revisions' THEN
            target_stays := EXISTS (SELECT 1 FROM question_revisions WHERE question_id=OLD.question_id);
          WHEN 'oral_revisions' THEN
            target_stays := EXISTS (SELECT 1 FROM oral_revisions WHERE question_id=OLD.question_id);
          ELSE
            target_stays := EXISTS (SELECT 1 FROM oral_knowledge_check_revisions
              WHERE knowledge_check_id=OLD.knowledge_check_id);
        END CASE;
      ELSE
        CASE TG_TABLE_NAME
          WHEN 'question_revisions' THEN
            target_stays := NOT EXISTS (SELECT 1 FROM written_questions WHERE current_revision_id=OLD.id);
          WHEN 'oral_revisions' THEN
            target_stays := NOT EXISTS (SELECT 1 FROM oral_questions WHERE current_revision_id=OLD.id);
          ELSE
            target_stays := NOT EXISTS (SELECT 1 FROM oral_knowledge_checks WHERE current_revision_id=OLD.id);
        END CASE;
      END IF;
      IF target_stays THEN
        RETURN NULL;
      END IF;
      UPDATE image_requests SET status='cancelled', decided_by=NULL, decision_client=NULL,
        decision_reason='Target withdrawn or removed'
      WHERE status IN ('proposed','confirmed') AND (proposal->>'questionId')::uuid=OLD.question_id
        AND CASE TG_TABLE_NAME
          WHEN 'question_revisions' THEN proposal->>'field'='explanation'
          WHEN 'oral_revisions' THEN proposal->>'field' IN ('answer','knowledge_check')
          ELSE (proposal->>'checkId')::uuid=(to_jsonb(OLD)->>'knowledge_check_id')::uuid END;
      RETURN OLD;
    END $$`
  yield* sql`CREATE TRIGGER cancel_written_images AFTER UPDATE OF withdrawn_at OR DELETE ON question_revisions
    FOR EACH ROW EXECUTE FUNCTION cancel_image_requests()`
  yield* sql`CREATE TRIGGER cancel_oral_images AFTER UPDATE OF withdrawn_at OR DELETE ON oral_revisions
    FOR EACH ROW EXECUTE FUNCTION cancel_image_requests()`
  yield* sql`CREATE TRIGGER cancel_check_images AFTER UPDATE OF withdrawn_at OR DELETE ON oral_knowledge_check_revisions
    FOR EACH ROW EXECUTE FUNCTION cancel_image_requests()`
})
