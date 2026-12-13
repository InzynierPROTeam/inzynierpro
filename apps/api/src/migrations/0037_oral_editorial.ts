import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`ALTER TABLE oral_revisions
    ADD COLUMN draft_version integer NOT NULL DEFAULT 1 CHECK (draft_version > 0),
    ADD COLUMN author_id uuid REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN origin text NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual','recalled','mcp')),
    ADD COLUMN verified_at timestamptz(3),
    ADD COLUMN verified_by uuid REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN verification_reasoning text CHECK (length(verification_reasoning) > 0),
    ADD CHECK (verified_at IS NOT NULL OR (verified_by IS NULL AND verification_reasoning IS NULL))`
  yield* sql`CREATE OR REPLACE FUNCTION protect_published_oral_revision() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP='DELETE' THEN
        IF OLD.published_at IS NOT NULL THEN RAISE EXCEPTION 'Published oral revisions are immutable'; END IF;
        RETURN OLD;
      END IF;
      IF OLD.published_at IS NOT NULL AND
        ((to_jsonb(NEW) - 'withdrawn_at' - 'withdrawal_reason' - 'author_id' - 'verified_by' - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'withdrawn_at' - 'withdrawal_reason' - 'author_id' - 'verified_by' - 'updated_at')
         OR (NEW.author_id IS NOT NULL AND NEW.author_id IS DISTINCT FROM OLD.author_id)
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
  yield* sql`ALTER TABLE oral_question_coverage DROP CONSTRAINT oral_question_coverage_qualification_path_id_question_id_fkey`
  yield* sql`ALTER TABLE oral_review_states DROP CONSTRAINT oral_review_states_qualification_path_id_question_id_fkey`
  yield* sql`CREATE UNIQUE INDEX oral_revisions_one_draft ON oral_revisions (question_id) WHERE published_at IS NULL`
  yield* sql`ALTER TABLE oral_questions DROP CONSTRAINT oral_questions_category_id_category_position_key,
    ADD CONSTRAINT oral_questions_category_id_category_position_key UNIQUE (category_id, category_position) DEFERRABLE INITIALLY DEFERRED`
  yield* sql`ALTER TABLE oral_question_regional_links
    ALTER COLUMN source_kind DROP NOT NULL,
    ADD COLUMN recalled_question_set_id uuid REFERENCES recalled_question_sets(id) ON DELETE SET NULL`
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
  yield* sql`CREATE OR REPLACE VIEW editorial_revisions AS
    SELECT 'written_question' AS type,q.id AS question_id,r.id AS revision_id,
    q.current_revision_id=r.id AS current,r.body AS question_text,NULL::jsonb AS oral_body,r.explanation AS solution
    FROM written_questions q
    JOIN question_revisions r ON r.question_id=q.id AND r.published_at IS NOT NULL
    UNION ALL
    SELECT 'oral_question',q.id,r.id,q.current_revision_id=r.id,NULL,r.body,r.answer
    FROM oral_questions q
    JOIN oral_revisions r ON r.question_id=q.id AND r.published_at IS NOT NULL
    UNION ALL
    SELECT 'knowledge_check',q.id,r.id,q.current_revision_id=r.id,r.prompt,NULL,r.explanation
    FROM oral_knowledge_checks q
    JOIN oral_knowledge_check_revisions r ON r.knowledge_check_id=q.id`
})
