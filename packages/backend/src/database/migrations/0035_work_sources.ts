import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE work_assessments (
    source_id uuid,
    position smallint,
    assessment text NOT NULL CHECK (assessment IN ('candidate','duplicate','unusable')),
    question_id uuid,
    PRIMARY KEY (source_id,position),
    FOREIGN KEY (source_id,position) REFERENCES recalled_questions,
    CHECK ((assessment='duplicate')=(question_id IS NOT NULL))
  )`
  yield* sql`CREATE TABLE work_redactions (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    item_id uuid NOT NULL REFERENCES work_items,
    type text NOT NULL,
    source_id uuid NOT NULL,
    field text NOT NULL CHECK (field IN ('comment','note','text')),
    position smallint NOT NULL,
    original text NOT NULL,
    actor_id uuid REFERENCES users ON DELETE SET NULL,
    expires_at timestamptz(3) NOT NULL,
    UNIQUE (source_id,field,position)
  )`
  yield* sql`CREATE INDEX work_redactions_item ON work_redactions(item_id)`
  yield* sql`CREATE INDEX work_redactions_expiry ON work_redactions(expires_at)`
  yield* sql`CREATE VIEW editorial_revisions AS
    SELECT 'written_question' AS type,q.id AS question_id,r.id AS revision_id,
    q.current_revision_id=r.id AS current,r.body AS question_text,NULL::jsonb AS oral_body,r.explanation AS solution
    FROM written_questions q
    JOIN question_revisions r ON r.question_id=q.id AND r.published_at IS NOT NULL
    UNION ALL
    SELECT 'oral_question',q.id,r.id,q.current_revision_id=r.id,NULL,r.body,r.answer
    FROM oral_questions q
    JOIN oral_revisions r ON r.question_id=q.id
    UNION ALL
    SELECT 'knowledge_check',q.id,r.id,q.current_revision_id=r.id,r.prompt,NULL,r.explanation
    FROM oral_knowledge_checks q
    JOIN oral_knowledge_check_revisions r ON r.knowledge_check_id=q.id`
})
