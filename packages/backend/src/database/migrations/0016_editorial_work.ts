import { fromMarkdown } from '@inzpro/rich-content/from-markdown'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import {
  firstGuidelines,
  firstGuidelinesChangeNote,
} from '~backend/database/content/FirstGuidelines.js'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE work_items (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    kind text NOT NULL CHECK (kind IN ('question_issue','app_issue','recalled_questions','task','edition_review','syllabus_review','reference_check','personal_data_check','chamber_data_check')),
    title text CHECK ((kind IN ('task','chamber_data_check')) = (title IS NOT NULL)),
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
    number integer NOT NULL UNIQUE CHECK (number > 0),
    content jsonb NOT NULL,
    change_note text NOT NULL,
    author_id uuid REFERENCES users ON DELETE SET NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX editorial_guideline_versions_by_author ON editorial_guideline_versions (author_id)`

  const content = yield* Effect.flatMap(
    fromMarkdown(firstGuidelines),
    Schema.encodeEffect(Schema.fromJsonString(RichContent)),
  )

  yield* sql`INSERT INTO editorial_guideline_versions (number, content, change_note)
    VALUES (1, ${content}::jsonb, ${firstGuidelinesChangeNote})`
})
