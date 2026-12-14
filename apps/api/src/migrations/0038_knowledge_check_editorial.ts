import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`ALTER TABLE oral_knowledge_check_revisions
    ADD COLUMN draft_version integer NOT NULL DEFAULT 1 CHECK (draft_version > 0),
    ADD COLUMN author_id uuid REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN origin text NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual','recalled','mcp')),
    ADD COLUMN withdrawn_at timestamptz(3),
    ADD COLUMN withdrawal_reason text CHECK (length(withdrawal_reason) > 0),
    ADD CHECK ((withdrawn_at IS NULL) = (withdrawal_reason IS NULL)),
    ADD CHECK (withdrawn_at IS NULL OR published_at IS NOT NULL)`
  yield* sql`CREATE OR REPLACE FUNCTION protect_published_oral_knowledge_check_revision() RETURNS trigger LANGUAGE plpgsql AS $$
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
  yield* sql`CREATE UNIQUE INDEX oral_knowledge_check_revisions_one_draft ON oral_knowledge_check_revisions (knowledge_check_id) WHERE published_at IS NULL`
  yield* sql`CREATE INDEX oral_knowledge_checks_by_question ON oral_knowledge_checks (question_id, created_at, id)`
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
    JOIN oral_knowledge_check_revisions r ON r.knowledge_check_id=q.id AND r.published_at IS NOT NULL`
})
