import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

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
})
