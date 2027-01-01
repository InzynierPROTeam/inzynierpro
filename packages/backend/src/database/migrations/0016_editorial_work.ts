import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE work_items (
    category_proposal jsonb,
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    kind text NOT NULL CHECK (kind IN ('question_issue','app_issue','recalled_questions','task','edition_review','syllabus_review','reference_check','personal_data_check','chamber_data_check','content_proposal','chamber_update_proposal')),
    title text CHECK ((kind IN ('task','chamber_data_check','chamber_update_proposal')) = (title IS NOT NULL)),
    description text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','done','dismissed','merged')),
    priority text NOT NULL CHECK (priority IN ('urgent','high','normal','low')),
    assignee_id uuid REFERENCES users ON DELETE SET NULL,
    previous_id uuid REFERENCES work_items,
    merged_into uuid REFERENCES work_items,
    question_id uuid,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now(),
    CHECK ((status='merged')=(merged_into IS NOT NULL)),
    CHECK ((kind='question_issue')=(question_id IS NOT NULL))
  )`
  yield* sql`CREATE UNIQUE INDEX work_items_one_active_issue ON work_items (question_id)
    WHERE kind = 'question_issue' AND status IN ('open','in_progress')`
  yield* sql`CREATE INDEX work_items_queue ON work_items(status,priority,created_at,id)`
  yield* sql`CREATE INDEX work_items_by_assignee ON work_items (assignee_id)`
  yield* sql`CREATE TABLE work_targets (
    item_id uuid REFERENCES work_items,
    type text CHECK (type IN ('written_question','oral_question','knowledge_check','document_edition','syllabus_edition','general_chamber','district_chamber')),
    target_id uuid,
    PRIMARY KEY (item_id,type,target_id)
  )`
  yield* sql`CREATE INDEX work_targets_identity ON work_targets(type,target_id)`
  yield* sql`CREATE UNIQUE INDEX work_targets_one_edition_per_review
    ON work_targets (item_id) WHERE type = 'document_edition'`
  yield* sql`CREATE UNIQUE INDEX work_targets_one_syllabus_per_review
    ON work_targets (item_id) WHERE type = 'syllabus_edition'`
  yield* sql`CREATE TABLE work_chamber_data_checks (
    item_id uuid PRIMARY KEY REFERENCES work_items,
    reason text NOT NULL CHECK (reason IN ('stale_contacts','unconfirmed_dates','missing_stage_dates')),
    exam_session_id uuid
  )`
  yield* sql`CREATE TABLE work_sources (
    item_id uuid NOT NULL REFERENCES work_items,
    type text CHECK (type IN ('question_report','recalled_question_set','app_report','eli_build')),
    source_id uuid,
    path_id uuid REFERENCES qualification_paths,
    question_type text CHECK (question_type IN ('written_question','oral_question','knowledge_check')),
    question_id uuid,
    PRIMARY KEY (type,source_id),
    CHECK ((question_type IS NULL)=(question_id IS NULL))
  )`
  yield* sql`CREATE INDEX work_sources_item ON work_sources(item_id)`
  yield* sql`CREATE UNIQUE INDEX work_sources_one_build_per_review
    ON work_sources (item_id) WHERE type = 'eli_build'`
  yield* sql`CREATE TABLE work_unattached_sources (
    item_id uuid NOT NULL REFERENCES work_items,
    type text NOT NULL CHECK (type IN ('question_report','recalled_question_set','app_report')),
    source_id uuid NOT NULL,
    path_id uuid REFERENCES qualification_paths,
    PRIMARY KEY (item_id,source_id)
  )`
  yield* sql`CREATE TABLE work_events (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    item_id uuid NOT NULL REFERENCES work_items,
    actor_id uuid REFERENCES users ON DELETE SET NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    kind text NOT NULL CHECK (kind IN ('status','priority','assignment','attached','detached','moved','merged','note','redaction','restored','assessment','fix','developed')),
    value text,
    source_id uuid,
    related_id uuid,
    assignee_id uuid REFERENCES users ON DELETE SET NULL,
    position smallint,
    reason text
  )`
  yield* sql`CREATE TABLE work_item_fixes (
    item_id uuid NOT NULL REFERENCES work_items,
    revision_id uuid NOT NULL,
    linked_at timestamptz(3),
    published_at timestamptz(3),
    PRIMARY KEY (item_id, revision_id)
  )`
  yield* sql`CREATE INDEX work_item_fixes_revision ON work_item_fixes(revision_id, linked_at DESC)`
  yield* sql`CREATE INDEX work_events_item ON work_events(item_id,id)`
  yield* sql`CREATE INDEX work_events_by_actor ON work_events (actor_id)`
  yield* sql`CREATE INDEX work_events_by_assignee ON work_events (assignee_id)`
  yield* sql`CREATE TABLE work_assessments (
    source_id uuid,
    position smallint,
    assessment text NOT NULL CHECK (assessment IN ('candidate','duplicate','unusable')),
    question_id uuid,
    PRIMARY KEY (source_id,position),
    FOREIGN KEY (source_id,position) REFERENCES recalled_questions,
    CHECK ((assessment='duplicate')=(question_id IS NOT NULL))
  )`
  yield* sql`CREATE INDEX assessments_by_question ON work_assessments (question_id)`
  yield* sql`CREATE TABLE developed_question_reports (
    source_id uuid NOT NULL,
    position smallint NOT NULL,
    question_id uuid NOT NULL,
    PRIMARY KEY (source_id, position, question_id),
    FOREIGN KEY (source_id, position) REFERENCES work_assessments ON DELETE CASCADE
  )`
  yield* sql`CREATE INDEX developed_reports_by_question ON developed_question_reports (question_id)`
  yield* sql`ALTER TABLE submission_redactions ADD FOREIGN KEY (item_id) REFERENCES work_items`
  yield* sql`CREATE TABLE reference_checks (
    item_id uuid PRIMARY KEY REFERENCES work_items,
    from_edition_id uuid NOT NULL REFERENCES document_editions,
    to_edition_id uuid NOT NULL REFERENCES document_editions,
    question_kind text NOT NULL,
    question_id uuid NOT NULL,
    revision_id uuid NOT NULL,
    fragments jsonb NOT NULL,
    UNIQUE (from_edition_id, to_edition_id, question_kind, question_id, revision_id)
  )`
  yield* sql`CREATE TABLE fragment_impact_decisions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    item_id uuid NOT NULL REFERENCES reference_checks,
    from_edition_id uuid NOT NULL REFERENCES document_editions,
    to_edition_id uuid NOT NULL REFERENCES document_editions,
    before_address text,
    after_address text,
    author_id uuid REFERENCES users ON DELETE SET NULL,
    reasoning text NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    UNIQUE NULLS NOT DISTINCT (from_edition_id, to_edition_id, before_address, after_address),
    CHECK (num_nonnulls(before_address, after_address) > 0),
    FOREIGN KEY (from_edition_id, before_address) REFERENCES document_section_contents (edition_id, address),
    FOREIGN KEY (to_edition_id, after_address) REFERENCES document_section_contents (edition_id, address)
  )`
  yield* sql`CREATE TABLE reference_check_verifications (
    item_id uuid PRIMARY KEY REFERENCES reference_checks,
    author_id uuid REFERENCES users ON DELETE SET NULL,
    reasoning text NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX fragment_impact_decisions_by_author ON fragment_impact_decisions (author_id)`
  yield* sql`CREATE INDEX reference_check_verifications_by_author ON reference_check_verifications (author_id)`
  yield* sql`CREATE TABLE editorial_guideline_versions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    kind text NOT NULL CHECK (kind IN ('general','written_question','oral_question','knowledge_check','verification','images','site_article','faq')),
    number integer NOT NULL CHECK (number > 0),
    UNIQUE (kind, number),
    content jsonb NOT NULL,
    change_note text NOT NULL,
    author_id uuid REFERENCES users ON DELETE SET NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX editorial_guideline_versions_by_author ON editorial_guideline_versions (author_id)`
  yield* sql`CREATE TABLE candidate_batches (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    origin text NOT NULL CHECK (origin IN ('manual','initial','recalled','mcp')),
    label text NOT NULL,
    description text,
    catalogue jsonb,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    recalled_set_id uuid UNIQUE REFERENCES recalled_question_sets,
    CHECK ((origin = 'recalled') = (recalled_set_id IS NOT NULL)),
    UNIQUE (id,origin)
  )`
  yield* sql`CREATE TABLE oral_category_approvals (
    source_id uuid PRIMARY KEY,
    mappings jsonb NOT NULL,
    approved_by uuid REFERENCES users ON DELETE SET NULL,
    approved_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TABLE question_candidates (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    batch_id uuid NOT NULL,
    origin text NOT NULL,
    claimed_by uuid REFERENCES users ON DELETE SET NULL,
    claim_expires_at timestamptz(3),
    recalled_position smallint,
    UNIQUE (batch_id, recalled_position),
    CHECK ((origin = 'recalled') = (recalled_position IS NOT NULL)),
    external_id uuid UNIQUE,
    kind text NOT NULL CHECK (kind IN ('written','oral')),
    question text NOT NULL,
    metadata jsonb NOT NULL,
    status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','claimed','converted','duplicate','rejected','needs_review')),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    FOREIGN KEY (batch_id,origin) REFERENCES candidate_batches(id,origin),
    CHECK ((origin = 'initial') = (external_id IS NOT NULL))
  )`
  yield* sql`CREATE INDEX candidate_expiry ON question_candidates(claim_expires_at) WHERE status='claimed'`
  yield* sql`CREATE INDEX candidate_queue ON question_candidates(batch_id,status,kind,id)`
  yield* sql`CREATE TABLE candidate_events (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    candidate_id uuid NOT NULL REFERENCES question_candidates ON DELETE CASCADE,
    status text NOT NULL,
    actor_id uuid REFERENCES users ON DELETE SET NULL,
    reason text,
    note text,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    CHECK (status <> 'needs_review' OR length(trim(note))>0 AND note IS NOT NULL),
    CHECK (status <> 'rejected' OR reason IS NOT NULL AND reason IN ('outdated','not_a_question','out_of_scope','unrepairable'))
  )`
  yield* sql`CREATE INDEX candidate_history ON candidate_events(candidate_id,id)`
  yield* sql`CREATE TABLE candidate_links (
    candidate_id uuid NOT NULL REFERENCES question_candidates ON DELETE CASCADE,
    target_type text NOT NULL CHECK (target_type IN ('draft','question','work_item','candidate')),
    target_id uuid NOT NULL,
    PRIMARY KEY (candidate_id,target_type,target_id)
  )`
  yield* sql`CREATE INDEX candidate_links_by_target ON candidate_links (target_id, target_type)`
  yield* sql`CREATE VIEW candidate_catalogue_targets AS
    SELECT c.id AS candidate_id,
      COALESCE(b.catalogue->'documentMappings'->>given.document_id, given.document_id) AS document_id,
      COALESCE((SELECT a.mappings->'categories'->>given.category_id FROM oral_category_approvals a
        WHERE a.mappings->'categories'->>given.category_id IS NOT NULL
        ORDER BY a.source_id = c.batch_id DESC, a.approved_at DESC LIMIT 1), given.category_id) AS category_id,
      COALESCE((SELECT a.mappings->'subcategories'->>given.subcategory_id FROM oral_category_approvals a
        WHERE a.mappings->'subcategories'->>given.subcategory_id IS NOT NULL
        ORDER BY a.source_id = c.batch_id DESC, a.approved_at DESC LIMIT 1), given.subcategory_id) AS subcategory_id
    FROM question_candidates c
    JOIN candidate_batches b ON b.id = c.batch_id
    CROSS JOIN LATERAL (SELECT c.metadata#>>'{classification,documentId}' AS document_id,
      c.metadata#>>'{classification,categoryId}' AS category_id,
      c.metadata#>>'{classification,subcategoryId}' AS subcategory_id) given`
  yield* sql`CREATE VIEW approved_candidate_evidence AS
    WITH RECURSIVE resolved(candidate_id, question_id) AS (
      SELECT l.candidate_id, COALESCE(w.question_id, o.question_id, l.target_id)
      FROM candidate_links l
      JOIN question_candidates c ON c.id = l.candidate_id
      LEFT JOIN question_revisions w ON l.target_type = 'draft' AND w.id = l.target_id
      LEFT JOIN oral_revisions o ON l.target_type = 'draft' AND o.id = l.target_id
      WHERE c.status IN ('converted', 'duplicate')
        AND (l.target_type = 'question' OR w.id IS NOT NULL OR o.id IS NOT NULL)
      UNION
      SELECT l.candidate_id, r.question_id
      FROM resolved r
      JOIN candidate_links l ON l.target_type = 'candidate' AND l.target_id = r.candidate_id
      JOIN question_candidates c ON c.id = l.candidate_id AND c.status = 'duplicate'
    )
    SELECT r.question_id, b.recalled_set_id, c.recalled_position,
      (c.metadata #>> '{statistics,independentReports}')::double precision AS independent_reports
    FROM resolved r
    JOIN question_candidates c ON c.id = r.candidate_id
    JOIN candidate_batches b ON b.id = c.batch_id`
  yield* sql`CREATE VIEW confirmed_exam_reports AS
    SELECT a.question_id, s.id AS report_id, 'recollection'::text AS source_kind,
      s.created_at AS reported_at, s.district_chamber_id, s.exam_session_id
    FROM (
      SELECT question_id, source_id
      FROM work_assessments
      WHERE question_id IS NOT NULL
      UNION ALL
      SELECT question_id, source_id
      FROM developed_question_reports
      UNION ALL
      SELECT e.question_id, a.source_id
      FROM approved_candidate_evidence e
      JOIN work_assessments a ON a.source_id = e.recalled_set_id
        AND a.position = e.recalled_position
      WHERE a.assessment = 'candidate'
    ) a
    JOIN recalled_question_sets s ON s.id = a.source_id
    UNION
    SELECT l.question_id, COALESCE(s.id, l.id), l.source_kind,
      COALESCE(s.created_at, l.created_at), l.district_chamber_id, COALESCE(s.exam_session_id, l.exam_session_id)
    FROM oral_question_regional_links l
    LEFT JOIN recalled_question_sets s ON s.id = l.recalled_question_set_id`
  yield* sql`CREATE FUNCTION study_importance(classification jsonb, path_id uuid)
    RETURNS integer LANGUAGE sql IMMUTABLE AS $$
      SELECT CASE (
        SELECT entry->>'importance'
        FROM jsonb_array_elements(classification->'importance') entry
        WHERE entry->>'pathId' = path_id::text
      ) WHEN 'core' THEN 1 WHEN 'supplementary' THEN -1 ELSE 0 END
    $$`
  yield* sql`CREATE FUNCTION study_report_count(target_question uuid)
    RETURNS double precision LANGUAGE sql STABLE AS $$
      SELECT COALESCE((
        SELECT MAX(independent_reports)
        FROM approved_candidate_evidence
        WHERE question_id = target_question
      ), 0) + (
        SELECT COUNT(DISTINCT report_id)
        FROM confirmed_exam_reports
        WHERE question_id = target_question
          AND source_kind = 'recollection'
      )
    $$`
  yield* sql`CREATE TABLE candidate_images (
    candidate_id uuid NOT NULL REFERENCES question_candidates ON DELETE CASCADE,
    asset_id uuid NOT NULL,
    storage_key text NOT NULL,
    PRIMARY KEY (candidate_id,asset_id)
  )`
  yield* sql`CREATE FUNCTION refresh_recalled_candidate() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      UPDATE question_candidates c
      SET question = NEW.text,
          metadata = c.metadata || jsonb_build_object('note',NEW.note)
      FROM candidate_batches b
      WHERE b.id = c.batch_id
        AND b.recalled_set_id = NEW.recalled_question_set_id
        AND c.recalled_position = NEW.position;
      RETURN NEW;
    END
  $$`
  yield* sql`CREATE TRIGGER refresh_recalled_candidate AFTER UPDATE OF text,note ON recalled_questions
    FOR EACH ROW EXECUTE FUNCTION refresh_recalled_candidate()`
})
