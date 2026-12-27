import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE reference_documents (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    kind text NOT NULL CHECK (kind IN ('statute','regulation','standard','code','manual','guideline')),
    code text NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(code) <= 80),
    abbreviation text NOT NULL CHECK (length(abbreviation) > 0),
    title text NOT NULL,
    description text CHECK (length(description) > 0),
    eli_identifier text,
    current_edition_id uuid,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE UNIQUE INDEX reference_documents_by_eli_identifier ON reference_documents (eli_identifier) WHERE eli_identifier ~ '^(DU|MP)/[1-9][0-9]{3}/[1-9][0-9]*$'`
  yield* sql`CREATE TRIGGER reference_documents_updated_at BEFORE UPDATE ON reference_documents FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE document_editions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    document_id uuid NOT NULL REFERENCES reference_documents(id),
    label text NOT NULL CHECK (length(label) > 0),
    text_kind text NOT NULL CHECK (text_kind IN ('official_consolidated','editorial_consolidation','original')),
    base_text text,
    amending_provisions jsonb NOT NULL DEFAULT '[]',
    state_date timestamptz(3),
    effective_from timestamptz(3) NOT NULL,
    external_url text NOT NULL CHECK (external_url ~ '^https?://[^[:space:]]+$'),
    pdf_asset_id uuid REFERENCES stored_files(id),
    availability text NOT NULL CHECK (availability IN ('full_content','pdf_only','metadata_only')),
    downloadable boolean NOT NULL DEFAULT false,
    published_at timestamptz(3),
    UNIQUE (id, document_id),
    CHECK (availability <> 'pdf_only' OR pdf_asset_id IS NOT NULL),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER document_editions_updated_at BEFORE UPDATE ON document_editions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE FUNCTION protect_edition_publication() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF OLD.published_at IS NOT NULL AND (to_jsonb(NEW) - ARRAY['availability', 'downloadable', 'updated_at']) IS DISTINCT FROM
        (to_jsonb(OLD) - ARRAY['availability', 'downloadable', 'updated_at']) THEN
        RAISE EXCEPTION 'Edition publication is final';
      END IF;
      RETURN NEW;
    END;
  $$`
  yield* sql`CREATE TRIGGER document_edition_publication_final BEFORE UPDATE ON document_editions FOR EACH ROW EXECUTE FUNCTION protect_edition_publication()`
  yield* sql`ALTER TABLE reference_documents ADD FOREIGN KEY (current_edition_id, id) REFERENCES document_editions(id, document_id)`
  yield* sql`CREATE INDEX document_editions_by_document ON document_editions (document_id)`
  yield* sql`CREATE INDEX document_editions_by_pdf_asset ON document_editions (pdf_asset_id)`
  yield* sql`CREATE TABLE document_section_contents (
    edition_id uuid NOT NULL REFERENCES document_editions(id),
    address text NOT NULL CHECK (address ~ '^[a-z]+:[0-9a-z]+(_[1-9][0-9]*)?(/[a-z]+:[0-9a-z]+(_[1-9][0-9]*)?)*$'),
    parent_address text,
    position integer NOT NULL CHECK (position > 0),
    title text CHECK (length(title) > 0),
    marker text CHECK (length(marker) > 0),
    status text NOT NULL DEFAULT 'in_force' CHECK (status IN ('in_force', 'repealed')),
    content jsonb,
    PRIMARY KEY (edition_id, address),
    FOREIGN KEY (edition_id, parent_address) REFERENCES document_section_contents(edition_id, address),
    UNIQUE NULLS NOT DISTINCT (edition_id, parent_address, position) DEFERRABLE INITIALLY DEFERRED,
    CHECK (parent_address <> address),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER document_section_contents_updated_at BEFORE UPDATE ON document_section_contents FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE FUNCTION protect_published_section_content() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF EXISTS (SELECT 1 FROM document_editions WHERE id IN (OLD.edition_id, NEW.edition_id) AND published_at IS NOT NULL) THEN
        RAISE EXCEPTION 'Section contents of published editions are immutable';
      END IF;
      IF TG_OP='DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END;
  $$`
  yield* sql`CREATE TRIGGER document_section_content_immutable BEFORE INSERT OR UPDATE OR DELETE ON document_section_contents FOR EACH ROW EXECUTE FUNCTION protect_published_section_content()`
  yield* sql`CREATE FUNCTION protect_published_edition_record() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF EXISTS (SELECT 1 FROM document_editions WHERE id IN (OLD.edition_id, NEW.edition_id) AND published_at IS NOT NULL) THEN
        RAISE EXCEPTION 'Records of published editions are immutable';
      END IF;
      IF TG_OP='DELETE' THEN RETURN OLD; END IF;
      RETURN NEW;
    END;
  $$`
  yield* sql`CREATE TABLE section_relocations (
    edition_id uuid NOT NULL REFERENCES document_editions(id),
    from_edition_id uuid NOT NULL REFERENCES document_editions(id),
    from_address text NOT NULL CHECK (from_address ~ '^[a-z]+:[0-9a-z]+(_[1-9][0-9]*)?(/[a-z]+:[0-9a-z]+(_[1-9][0-9]*)?)*$'),
    to_address text NOT NULL CHECK (to_address ~ '^[a-z]+:[0-9a-z]+(_[1-9][0-9]*)?(/[a-z]+:[0-9a-z]+(_[1-9][0-9]*)?)*$'),
    reason text NOT NULL CHECK (length(reason) > 0),
    PRIMARY KEY (edition_id, from_address),
    CHECK (from_address <> to_address),
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER section_relocation_immutable BEFORE INSERT OR UPDATE OR DELETE ON section_relocations FOR EACH ROW EXECUTE FUNCTION protect_published_edition_record()`
  yield* sql`CREATE TABLE path_documents (
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    document_id uuid NOT NULL REFERENCES reference_documents(id),
    PRIMARY KEY (qualification_path_id, document_id),
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX path_documents_by_document ON path_documents (document_id)`
  yield* sql`CREATE TABLE path_scope_versions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    version integer NOT NULL CHECK (version > 0),
    label text NOT NULL CHECK (length(label) > 0),
    acts_label text CHECK (length(acts_label) > 0),
    standards_label text CHECK (length(standards_label) > 0),
    previous_version_id uuid REFERENCES path_scope_versions(id),
    UNIQUE (qualification_path_id, version),
    UNIQUE (id, qualification_path_id),
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TABLE path_scope_version_sessions (
    scope_version_id uuid NOT NULL REFERENCES path_scope_versions(id),
    exam_session_id uuid NOT NULL REFERENCES exam_sessions(id),
    list_kind text NOT NULL CHECK (list_kind IN ('legal_acts','standards')),
    PRIMARY KEY (scope_version_id, exam_session_id, list_kind)
  )`
  yield* sql`CREATE TABLE path_scope_documents (
    scope_version_id uuid NOT NULL,
    qualification_path_id uuid NOT NULL,
    document_id uuid NOT NULL,
    edition_id uuid REFERENCES document_editions(id),
    position integer NOT NULL CHECK (position > 0),
    depth text CHECK (depth IN ('detailed','general')),
    partial_scope text CHECK (length(partial_scope) > 0),
    covered_units jsonb NOT NULL DEFAULT '[]',
    PRIMARY KEY (scope_version_id, document_id),
    CONSTRAINT path_scope_documents_position_key UNIQUE (scope_version_id, position) DEFERRABLE INITIALLY DEFERRED,
    FOREIGN KEY (scope_version_id, qualification_path_id) REFERENCES path_scope_versions(id, qualification_path_id),
    FOREIGN KEY (qualification_path_id, document_id) REFERENCES path_documents(qualification_path_id, document_id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER path_scope_documents_updated_at BEFORE UPDATE ON path_scope_documents FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE FUNCTION path_scope_version(path uuid, session uuid) RETURNS uuid LANGUAGE sql STABLE AS $$
    SELECT v.id
    FROM path_scope_versions v
    WHERE v.qualification_path_id = path
    ORDER BY EXISTS (
      SELECT 1 FROM path_scope_version_sessions s
      WHERE s.scope_version_id = v.id AND s.exam_session_id = session
    ) DESC, CASE WHEN NOT EXISTS (
      SELECT 1 FROM path_scope_version_sessions s
      WHERE s.scope_version_id = v.id AND s.exam_session_id = session
    ) THEN (
      SELECT MAX(e.written_at)
      FROM path_scope_version_sessions s
      JOIN exam_sessions e ON e.id = s.exam_session_id
      WHERE s.scope_version_id = v.id
    ) END DESC NULLS LAST, v.version DESC
    LIMIT 1
  $$`
  yield* sql`CREATE FUNCTION learner_exam_session(learner uuid, path uuid) RETURNS uuid LANGUAGE sql STABLE AS $$
    SELECT g.exam_session_id
    FROM user_exam_goals g
    WHERE g.user_id = learner AND g.qualification_path_id = path
    ORDER BY g.version DESC
    LIMIT 1
  $$`
  yield* sql`CREATE FUNCTION current_scope_documents(path uuid) RETURNS SETOF path_scope_documents LANGUAGE sql STABLE AS $$
    SELECT d.* FROM path_scope_documents d
    WHERE d.scope_version_id = path_scope_version(path, NULL)
  $$`
  yield* sql`CREATE FUNCTION learner_scope_documents(learner uuid, path uuid) RETURNS SETOF path_scope_documents LANGUAGE sql STABLE AS $$
    SELECT d.* FROM path_scope_documents d
    WHERE d.scope_version_id = path_scope_version(path, learner_exam_session(learner, path))
  $$`
  yield* sql`CREATE TABLE edition_official_files (
    edition_id uuid NOT NULL REFERENCES document_editions(id),
    position integer NOT NULL CHECK (position >= 0),
    asset_id uuid NOT NULL REFERENCES stored_files(id),
    title text NOT NULL CHECK (length(title) > 0),
    source_url text NOT NULL CHECK (source_url ~ '^https?://[^[:space:]]+$'),
    PRIMARY KEY (edition_id, position)
  )`
  yield* sql`ALTER TABLE edition_official_files ADD CONSTRAINT edition_official_files_asset_key UNIQUE (asset_id)`
  yield* sql`CREATE TRIGGER edition_official_file_immutable BEFORE INSERT OR UPDATE OR DELETE ON edition_official_files FOR EACH ROW EXECUTE FUNCTION protect_published_edition_record()`
  yield* sql`CREATE TABLE eli_builds (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    identifier text NOT NULL,
    amendments jsonb,
    edition_id uuid REFERENCES document_editions(id),
    report jsonb,
    actor_id uuid REFERENCES users ON DELETE SET NULL,
    failure_reason text CHECK (failure_reason IN ('EliUnavailable','OfficialEliPdfUnavailable','DuplicateEliSection','SourceConflict','InfrastructureError')),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    CHECK ((edition_id IS NULL) = (report IS NULL))
  )`
  yield* sql`CREATE INDEX eli_builds_by_actor ON eli_builds (actor_id)`
  yield* sql`CREATE TABLE eli_build_warnings (
    build_id uuid NOT NULL REFERENCES eli_builds(id) ON DELETE CASCADE,
    position integer NOT NULL CHECK (position >= 0),
    kind text NOT NULL CHECK (length(kind) > 0),
    reason text CHECK (length(reason) > 0),
    instruction text,
    address text,
    handled boolean NOT NULL DEFAULT false,
    resolution_address text,
    PRIMARY KEY (build_id, position)
  )`
  yield* sql`CREATE TABLE eli_build_instructions (
    build_id uuid NOT NULL REFERENCES eli_builds(id) ON DELETE CASCADE,
    position integer NOT NULL CHECK (position >= 0),
    identifier text NOT NULL,
    article text NOT NULL,
    point text NOT NULL,
    instruction text,
    address text NOT NULL,
    PRIMARY KEY (build_id, position)
  )`
  yield* sql`CREATE INDEX eli_builds_by_identifier ON eli_builds (identifier, id DESC)`
  yield* sql`CREATE INDEX eli_builds_by_edition ON eli_builds (edition_id, id)`
  yield* sql`CREATE TABLE syllabus_series (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    general_chamber_id uuid NOT NULL REFERENCES general_chambers(id),
    kind text NOT NULL CHECK (kind IN ('legal_acts','standards')),
    name text NOT NULL CHECK (length(name) > 0),
    UNIQUE (general_chamber_id, kind),
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TABLE syllabus_editions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    series_id uuid NOT NULL REFERENCES syllabus_series(id),
    number text NOT NULL CHECK (length(number) > 0),
    published_on timestamptz(3) NOT NULL,
    state_date timestamptz(3) NOT NULL,
    previous_edition_id uuid REFERENCES syllabus_editions(id),
    pdf_asset_id uuid NOT NULL REFERENCES stored_files(id),
    UNIQUE (series_id, number),
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX syllabus_editions_by_pdf_asset ON syllabus_editions (pdf_asset_id)`
  yield* sql`CREATE TABLE syllabus_edition_sessions (
    edition_id uuid NOT NULL REFERENCES syllabus_editions(id),
    exam_session_id uuid NOT NULL REFERENCES exam_sessions(id),
    PRIMARY KEY (edition_id, exam_session_id)
  )`
  yield* sql`CREATE TABLE syllabus_interpretations (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    edition_id uuid NOT NULL REFERENCES syllabus_editions(id),
    version integer NOT NULL CHECK (version > 0),
    author_id uuid REFERENCES users ON DELETE SET NULL,
    UNIQUE (edition_id, version),
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX syllabus_interpretations_by_author ON syllabus_interpretations (author_id)`
  yield* sql`CREATE TABLE syllabus_items (
    interpretation_id uuid NOT NULL REFERENCES syllabus_interpretations(id),
    position integer NOT NULL CHECK (position > 0),
    title text NOT NULL CHECK (length(title) > 0),
    target jsonb NOT NULL,
    partial_scope text CHECK (length(partial_scope) > 0),
    covered_units jsonb NOT NULL DEFAULT '[]',
    PRIMARY KEY (interpretation_id, position)
  )`
  yield* sql`CREATE TABLE syllabus_item_paths (
    interpretation_id uuid NOT NULL,
    position integer NOT NULL,
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    depth text CHECK (depth IN ('detailed','general')),
    PRIMARY KEY (interpretation_id, position, qualification_path_id),
    FOREIGN KEY (interpretation_id, position) REFERENCES syllabus_items(interpretation_id, position)
  )`
  yield* sql`CREATE TABLE syllabus_readings (
    edition_id uuid PRIMARY KEY REFERENCES syllabus_editions(id),
    unreadable_rows integer NOT NULL CHECK (unreadable_rows >= 0),
    read_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TABLE syllabus_confirmations (
    interpretation_id uuid PRIMARY KEY REFERENCES syllabus_interpretations(id),
    actor_id uuid REFERENCES users ON DELETE SET NULL,
    confirmed_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX syllabus_confirmations_by_actor ON syllabus_confirmations (actor_id)`
})
