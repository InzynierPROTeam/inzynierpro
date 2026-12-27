import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE general_chambers (id uuid PRIMARY KEY DEFAULT uuidv7(), code text NOT NULL UNIQUE, name text NOT NULL, short_name text NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER general_chambers_updated_at BEFORE UPDATE ON general_chambers FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE district_chambers (
    id uuid PRIMARY KEY DEFAULT uuidv7(), general_chamber_id uuid NOT NULL REFERENCES general_chambers(id),
    code text NOT NULL UNIQUE, name text NOT NULL, short_name text NOT NULL,
    sort_order integer NOT NULL, published boolean NOT NULL DEFAULT false,
    source_url text NOT NULL, checked_at timestamptz(3) NOT NULL,
    UNIQUE (general_chamber_id, sort_order),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER district_chambers_updated_at BEFORE UPDATE ON district_chambers FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE exam_sessions (
    id uuid PRIMARY KEY DEFAULT uuidv7(), general_chamber_id uuid NOT NULL REFERENCES general_chambers(id), name text NOT NULL,
    written_at timestamptz(3) NOT NULL, is_confirmed boolean NOT NULL, oral_planning_at timestamptz(3) NOT NULL,
    selection_closes_at timestamptz(3) NOT NULL, published boolean NOT NULL DEFAULT false,
    source_url text NOT NULL, checked_at timestamptz(3) NOT NULL,
    CHECK (selection_closes_at >= written_at), CHECK (selection_closes_at >= oral_planning_at),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER exam_sessions_updated_at BEFORE UPDATE ON exam_sessions FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE specializations (id uuid PRIMARY KEY DEFAULT uuidv7(), code text NOT NULL UNIQUE, name text NOT NULL, description text, general_chamber_id uuid NOT NULL REFERENCES general_chambers(id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER specializations_updated_at BEFORE UPDATE ON specializations FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE qualification_kinds (id uuid PRIMARY KEY DEFAULT uuidv7(), code text NOT NULL UNIQUE, name text NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER qualification_kinds_updated_at BEFORE UPDATE ON qualification_kinds FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE qualification_scopes (id uuid PRIMARY KEY DEFAULT uuidv7(), code text NOT NULL UNIQUE, name text NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER qualification_scopes_updated_at BEFORE UPDATE ON qualification_scopes FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE qualification_paths (
 id uuid PRIMARY KEY DEFAULT uuidv7(), name text NOT NULL,
 specialization_id uuid NOT NULL REFERENCES specializations(id),
 qualification_kind_id uuid NOT NULL REFERENCES qualification_kinds(id),
 qualification_scope_id uuid NOT NULL REFERENCES qualification_scopes(id),
 published boolean NOT NULL DEFAULT false,
 UNIQUE (specialization_id, qualification_kind_id, qualification_scope_id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER qualification_paths_updated_at BEFORE UPDATE ON qualification_paths FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE chamber_offices (
    id uuid PRIMARY KEY DEFAULT uuidv7(),
    general_chamber_id uuid REFERENCES general_chambers(id),
    district_chamber_id uuid REFERENCES district_chambers(id),
    name text NOT NULL, address text NOT NULL, is_primary boolean NOT NULL DEFAULT false,
    opening_hours text, sort_order integer NOT NULL, published boolean NOT NULL DEFAULT false,
    source_url text NOT NULL, checked_at timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now(),
    CHECK ((general_chamber_id IS NOT NULL) <> (district_chamber_id IS NOT NULL))
  )`
  yield* sql`CREATE INDEX chamber_offices_general ON chamber_offices(general_chamber_id)`
  yield* sql`CREATE INDEX chamber_offices_district ON chamber_offices(district_chamber_id)`
  yield* sql`CREATE TRIGGER chamber_offices_updated_at BEFORE UPDATE ON chamber_offices FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE chamber_office_phones (
    id uuid PRIMARY KEY DEFAULT uuidv7(), office_id uuid NOT NULL REFERENCES chamber_offices(id) ON DELETE CASCADE,
    value text NOT NULL, label text, sort_order integer NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX chamber_office_phones_office ON chamber_office_phones(office_id)`
  yield* sql`CREATE TRIGGER chamber_office_phones_updated_at BEFORE UPDATE ON chamber_office_phones FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE chamber_office_emails (
    id uuid PRIMARY KEY DEFAULT uuidv7(), office_id uuid NOT NULL REFERENCES chamber_offices(id) ON DELETE CASCADE,
    value text NOT NULL, label text, sort_order integer NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE INDEX chamber_office_emails_office ON chamber_office_emails(office_id)`
  yield* sql`CREATE TRIGGER chamber_office_emails_updated_at BEFORE UPDATE ON chamber_office_emails FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE chamber_websites (
    id uuid PRIMARY KEY DEFAULT uuidv7(), general_chamber_id uuid REFERENCES general_chambers(id),
    district_chamber_id uuid REFERENCES district_chambers(id),
    url text NOT NULL, label text, kind text NOT NULL CHECK (kind IN ('website','bip','facebook','linkedin','other')),
    sort_order integer NOT NULL, published boolean NOT NULL DEFAULT false,
    source_url text NOT NULL, checked_at timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now(),
    CHECK ((general_chamber_id IS NOT NULL) <> (district_chamber_id IS NOT NULL))
  )`
  yield* sql`CREATE INDEX chamber_websites_general ON chamber_websites(general_chamber_id)`
  yield* sql`CREATE INDEX chamber_websites_district ON chamber_websites(district_chamber_id)`
  yield* sql`CREATE TRIGGER chamber_websites_updated_at BEFORE UPDATE ON chamber_websites FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE process_stages (
    id uuid PRIMARY KEY DEFAULT uuidv7(), general_chamber_id uuid NOT NULL REFERENCES general_chambers(id),
    code text NOT NULL, name text NOT NULL, description jsonb NOT NULL,
    phase text NOT NULL CHECK (phase IN ('formalities','exam','after-exam')),
    sort_order integer NOT NULL, published boolean NOT NULL DEFAULT false,
    source_url text NOT NULL, checked_at timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now(),
    UNIQUE (general_chamber_id, code), UNIQUE (general_chamber_id, sort_order),
    CONSTRAINT process_stages_chamber UNIQUE (id, general_chamber_id)
  )`
  yield* sql`CREATE TRIGGER process_stages_updated_at BEFORE UPDATE ON process_stages FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE process_stage_dates (
    id uuid PRIMARY KEY DEFAULT uuidv7(), stage_id uuid NOT NULL REFERENCES process_stages(id) ON DELETE CASCADE,
    exam_session_id uuid NOT NULL REFERENCES exam_sessions(id),
    district_chamber_id uuid REFERENCES district_chambers(id),
    starts_at timestamptz(3) NOT NULL, ends_at timestamptz(3), is_confirmed boolean NOT NULL,
    changed_at timestamptz(3),
    removed_at timestamptz(3),
    source_url text NOT NULL, checked_at timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now(),
    CHECK (ends_at IS NULL OR ends_at > starts_at)
  )`
  yield* sql`CREATE UNIQUE INDEX process_stage_dates_scope ON process_stage_dates (stage_id, exam_session_id, district_chamber_id) NULLS NOT DISTINCT WHERE removed_at IS NULL`
  yield* sql`CREATE INDEX process_stage_dates_session ON process_stage_dates (exam_session_id)`
  yield* sql`CREATE TRIGGER process_stage_dates_updated_at BEFORE UPDATE ON process_stage_dates FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE checklist_items (
    id uuid PRIMARY KEY DEFAULT uuidv7(), general_chamber_id uuid NOT NULL REFERENCES general_chambers(id),
    stage_id uuid, text text NOT NULL, sort_order integer NOT NULL, carries_over boolean NOT NULL,
    published boolean NOT NULL DEFAULT false, source_url text NOT NULL, checked_at timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(), updated_at timestamptz(3) NOT NULL DEFAULT now(),
    FOREIGN KEY (stage_id, general_chamber_id) REFERENCES process_stages(id, general_chamber_id),
    UNIQUE (general_chamber_id, sort_order)
  )`
  yield* sql`CREATE TRIGGER checklist_items_updated_at BEFORE UPDATE ON checklist_items FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE chamber_update_proposals (
    item_id uuid PRIMARY KEY,
    author_id uuid REFERENCES users(id) ON DELETE SET NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    change jsonb NOT NULL,
    before jsonb
  )`
  yield* sql`CREATE INDEX chamber_update_proposals_by_author ON chamber_update_proposals (author_id)`
})
