import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'

const ColumnReference = Schema.Struct({ tableName: Schema.String, columnName: Schema.String })

const Count = Schema.Struct({ count: Schema.Int })

export const accountRecordStatements = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return {
    findUserColumns: SqlSchema.findAll({
      Request: Schema.Void,
      Result: Schema.Struct({
        ...ColumnReference.fields,
        onUserDelete: Schema.Literals(['cascade', 'set null', 'other', 'no foreign key']),
      }),
      execute: () => sql`
        WITH user_keys AS (
          SELECT referencing.relname AS table_name,
            attribute.attname AS column_name,
            CASE key.confdeltype WHEN 'c' THEN 'cascade' WHEN 'n' THEN 'set null' ELSE 'other' END AS on_user_delete
          FROM pg_constraint AS key
          JOIN pg_class AS referencing ON referencing.oid = key.conrelid
          JOIN pg_attribute AS attribute
            ON attribute.attrelid = key.conrelid AND attribute.attnum = ANY(key.conkey)
          WHERE key.contype = 'f' AND key.confrelid = 'users'::regclass
        )
        SELECT table_name::text, column_name::text, on_user_delete FROM user_keys
        UNION ALL
        SELECT candidate.table_name::text, candidate.column_name::text, 'no foreign key'
        FROM information_schema.columns AS candidate
        WHERE candidate.table_schema = current_schema()
          AND candidate.column_name ~ '((user|owner|actor|author|assignee)_id|verified_by)$'
          AND NOT EXISTS (
            SELECT 1 FROM user_keys
            WHERE user_keys.table_name = candidate.table_name
              AND user_keys.column_name = candidate.column_name
          )
        ORDER BY 1, 2
      `,
    }),
    findTables: SqlSchema.findAll({
      Request: Schema.Void,
      Result: Schema.Struct({ tableName: Schema.String }),
      execute: () => sql`
        SELECT table_name::text FROM information_schema.tables
        WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'
        ORDER BY 1
      `,
    }),
    countRowsOfUser: SqlSchema.findOne({
      Request: Schema.Struct({ ...ColumnReference.fields, userId: UserId }),
      Result: Count,
      execute: ({ tableName, columnName, userId }) => sql`
        SELECT count(*)::integer AS count FROM ${sql(tableName)}
        WHERE ${sql(columnName)} = ${userId}
      `,
    }),
    countRows: SqlSchema.findOne({
      Request: Schema.String,
      Result: Count,
      execute: tableName => sql`SELECT count(*)::integer AS count FROM ${sql(tableName)}`,
    }),
    countMentions: SqlSchema.findOne({
      Request: Schema.Struct({ tableName: Schema.String, text: Schema.String }),
      Result: Count,
      execute: ({ tableName, text }) => sql`
        SELECT count(*)::integer AS count FROM ${sql(tableName)} AS record
        WHERE strpos(record::text, ${text}) > 0
      `,
    }),
    findContent: SqlSchema.findAll({
      Request: Schema.String,
      Result: Schema.Struct({ content: Schema.String }),
      execute: tableName => sql`
        SELECT record::text AS content FROM ${sql(tableName)} AS record ORDER BY 1
      `,
    }),
    insertRecordsNoEndpointWrites: (userId: UserId) =>
      Effect.all(
        [
          sql`
            INSERT INTO image_requests (proposal, status, requested_by, decided_by, decision_reason)
            VALUES ('{}', 'rejected', ${userId}, ${userId}, 'Test-only')
          `,
          sql`
            INSERT INTO oral_category_approvals (source_id, mappings, approved_by)
            VALUES (uuidv7(), '{}', ${userId})
          `,
          sql`
            UPDATE question_candidates SET claimed_by = ${userId}
            WHERE id = (SELECT id FROM question_candidates WHERE status = 'claimed' ORDER BY id LIMIT 1)
          `,
          sql`
            UPDATE question_revisions SET claimed_by = ${userId}
            WHERE id = (SELECT id FROM question_revisions WHERE published_at IS NULL ORDER BY id LIMIT 1)
          `,
          sql`
            UPDATE oral_revisions SET claimed_by = ${userId}
            WHERE id = (SELECT id FROM oral_revisions WHERE published_at IS NULL ORDER BY id LIMIT 1)
          `,
          sql`
            INSERT INTO candidate_events (candidate_id, actor_id, status)
            SELECT id, ${userId}, status FROM question_candidates WHERE status = 'new' ORDER BY id LIMIT 1
          `,
          sql`
            INSERT INTO auth_accounts (user_id, account_id, provider_id)
            VALUES (${userId}, ${userId}, 'google')
          `,
          sql`
            WITH client AS (
              INSERT INTO oauth_clients (client_id, user_id, redirect_uris)
              VALUES (${userId}, ${userId}, '[]')
              RETURNING client_id
            ), consent AS (
              INSERT INTO oauth_consents (client_id, user_id, scopes)
              SELECT client_id, ${userId}, '[]' FROM client
            ), refresh AS (
              INSERT INTO oauth_refresh_tokens (token, client_id, user_id, expires_at, scopes)
              SELECT client_id, client_id, ${userId}, now(), '[]' FROM client
              RETURNING id, client_id
            )
            INSERT INTO oauth_access_tokens
              (token, client_id, user_id, refresh_id, expires_at, scopes)
            SELECT client_id, client_id, ${userId}, id, now(), '[]' FROM refresh
          `,
          sql`
            INSERT INTO streak_bridge_events (user_id, event_key, reason, study_day, bridge_change)
            VALUES (${userId}, 'test-milestone', 'streak_milestone', now(), 1)
          `,
          sql`
            INSERT INTO learning_streaks
              (user_id, current_streak, longest_streak, last_qualifying_day)
            VALUES (${userId}, 1, 1, now())
          `,
          sql`
            INSERT INTO written_learning_rounds (user_id, qualification_path_id, round_number)
            SELECT user_id, qualification_path_id, 2 FROM user_qualification_paths
            WHERE user_id = ${userId}
          `,
          sql`
            INSERT INTO oral_learning_rounds (user_id, qualification_path_id, round_number)
            SELECT user_id, qualification_path_id, 2 FROM user_qualification_paths
            WHERE user_id = ${userId}
          `,
          sql`
            INSERT INTO streak_bridge_balances (user_id, bridge_count) VALUES (${userId}, 1)
          `,
          sql`
            INSERT INTO notifications (user_id, kind, payload)
            VALUES (${userId}, 'badge_earned', '{}')
          `,
          sql`
            INSERT INTO written_question_path_changes
              (question_id, qualification_path_id, actor_id, change, changed_at)
            SELECT question_id, qualification_path_id, ${userId}, 'added', now()
            FROM path_questions LIMIT 1
          `,
          sql`
            INSERT INTO oral_question_structure_changes
              (question_id, actor_id, changed_at, kind, previous_position, position)
            SELECT id, ${userId}, now(), 'reordered', 1, 2 FROM oral_questions LIMIT 1
          `,
          sql`
            WITH edition AS (
              INSERT INTO document_editions
                (document_id, label, text_kind, effective_from, external_url, availability)
              SELECT id, 'Test-only edition', 'original', now(), 'https://example.com', 'metadata_only'
              FROM reference_documents LIMIT 1
              RETURNING id
            ),
            section AS (
              INSERT INTO document_section_contents (edition_id, address, position)
              SELECT id, 'arti:1', 1 FROM edition
              RETURNING edition_id, address
            ),
            item AS (
              INSERT INTO work_items (kind, priority) VALUES ('reference_check', 'low')
              RETURNING id
            ),
            reference_check AS (
              INSERT INTO reference_checks (
                item_id, from_edition_id, to_edition_id, question_kind, question_id, revision_id, fragments
              )
              SELECT item.id, section.edition_id, section.edition_id, 'written', item.id, item.id, '[]'
              FROM item, section
              RETURNING item_id, from_edition_id
            ),
            decision AS (
              INSERT INTO fragment_impact_decisions
                (item_id, from_edition_id, to_edition_id, after_address, author_id, reasoning)
              SELECT item_id, from_edition_id, from_edition_id, 'arti:1', ${userId}, 'Test-only'
              FROM reference_check
              RETURNING item_id
            )
            INSERT INTO reference_check_verifications (item_id, author_id, reasoning)
            SELECT item_id, ${userId}, 'Test-only' FROM decision
          `,
          sql`
            INSERT INTO editorial_guideline_versions (kind, number, content, change_note, author_id)
            SELECT 'site_article', max(number) + 1, '{"version":1,"doc":{"type":"doc","content":[{"type":"paragraph"}]}}', 'Test-only', ${userId}
            FROM editorial_guideline_versions
            WHERE kind = 'site_article'
          `,
          sql`
            INSERT INTO chamber_update_proposals (item_id, author_id, change)
            VALUES (uuidv7(), ${userId}, '{}')
          `,
          sql`
            INSERT INTO content_proposals
              (written_revision_id, author_id, guidelines_versions, item_id, flagged, cleared_at, cleared_by)
            SELECT id, ${userId}, '[{"kind":"general","version":1},{"kind":"written_question","version":1}]'::jsonb, uuidv7(), true, now(), ${userId}
            FROM question_revisions
            WHERE NOT EXISTS (
              SELECT 1 FROM content_proposals WHERE written_revision_id = question_revisions.id
            )
            LIMIT 1
          `,
        ],
        { discard: true },
      ),
  }
})
