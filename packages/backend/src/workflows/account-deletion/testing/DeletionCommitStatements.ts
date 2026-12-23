import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export const deletionCommitStatements = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const removeCommitGate = sql`DROP TRIGGER IF EXISTS wait_before_deletion_commit ON users`

  return {
    removeCommitGate,
    installCommitGate: Effect.all(
      [
        sql`
          CREATE OR REPLACE FUNCTION wait_before_deletion_commit() RETURNS trigger
          LANGUAGE plpgsql AS $$
          BEGIN
            PERFORM pg_advisory_xact_lock(hashtext(NEW.id::text));
            RETURN NULL;
          END
          $$
        `,
        removeCommitGate,
        sql`
          CREATE CONSTRAINT TRIGGER wait_before_deletion_commit
          AFTER UPDATE OF deletion_requested_at ON users
          DEFERRABLE INITIALLY DEFERRED
          FOR EACH ROW EXECUTE FUNCTION wait_before_deletion_commit()
        `,
      ],
      { discard: true },
    ),
    holdDeletionCommit: (userId: UserId) => sql`SELECT pg_advisory_xact_lock(hashtext(${userId}))`,
  }
})
