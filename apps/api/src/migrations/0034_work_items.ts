import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE work_items (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    kind text NOT NULL CHECK (kind IN ('question_issue','app_issue','recalled_questions','task','edition_review','reference_check')),
    title text CHECK ((kind='task') = (title IS NOT NULL)),
    description text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','done','dismissed','merged')),
    priority text NOT NULL CHECK (priority IN ('urgent','high','normal','low')),
    assignee_id uuid REFERENCES users ON DELETE SET NULL,
    previous_id uuid REFERENCES work_items,
    merged_into uuid REFERENCES work_items,
    resolving_revision_id uuid,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now(),
    CHECK ((status='merged')=(merged_into IS NOT NULL))
  )`
  yield* sql`CREATE INDEX work_items_queue ON work_items(status,priority,created_at,id)`
  yield* sql`CREATE TABLE work_targets (
    item_id uuid REFERENCES work_items,
    type text,
    target_id uuid,
    PRIMARY KEY (item_id,type,target_id)
  )`
  yield* sql`CREATE INDEX work_targets_identity ON work_targets(type,target_id)`
  yield* sql`CREATE UNIQUE INDEX work_targets_one_edition_per_review
    ON work_targets (item_id) WHERE type = 'document_edition'`
  yield* sql`CREATE TABLE work_sources (
    item_id uuid NOT NULL REFERENCES work_items,
    type text,
    source_id uuid,
    path_id uuid REFERENCES qualification_paths,
    PRIMARY KEY (type,source_id)
  )`
  yield* sql`CREATE INDEX work_sources_item ON work_sources(item_id)`
  yield* sql`CREATE UNIQUE INDEX work_sources_one_build_per_review
    ON work_sources (item_id) WHERE type = 'eli_build'`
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
    position smallint
  )`
  yield* sql`CREATE INDEX work_events_fix ON work_events(related_id, id DESC) WHERE kind = 'fix'`
  yield* sql`CREATE INDEX work_events_item ON work_events(item_id,id)`
})
