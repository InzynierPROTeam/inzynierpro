import { noTeamAccess, Permission } from '@inzpro/domain/common/permission'
import { adminRole, UserRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

import { StaffReadError } from '../application/errors.js'
import { StaffReader } from '../application/staff.reader.js'

const AccessRows = Schema.Array(
  Schema.Struct({ role: UserRole, permission: Schema.NullOr(Permission) }),
)

const AccountRows = Schema.Array(Schema.Struct({ id: UserId }))

export const StaffReaderLive = Layer.effect(
  StaffReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return StaffReader.of({
      accessOf: Effect.fn('StaffReader.accessOf')(
        function* (userId) {
          const rows = yield* sql`SELECT u.role,p.permission FROM users u
 LEFT JOIN staff_permissions p ON p.user_id=u.id
 WHERE u.id=${userId} AND u.deletion_requested_at IS NULL ORDER BY p.permission`

          const accessRows = yield* Schema.decodeUnknownEffect(AccessRows)(rows)

          return Option.match(Arr.head(accessRows), {
            onNone: () => noTeamAccess,
            onSome: ({ role }) => ({
              role,
              permissions: accessRows.flatMap(({ permission }) =>
                permission === null ? [] : [permission],
              ),
            }),
          })
        },
        Effect.mapError(cause => new StaffReadError({ cause })),
      ),
      accountIdByEmail: Effect.fn('StaffReader.accountIdByEmail')(
        function* (email) {
          const storedEmail = email.toLowerCase()

          const rows =
            yield* sql`SELECT id FROM users WHERE email=${storedEmail} AND deletion_requested_at IS NULL LIMIT 1`

          const accounts = yield* Schema.decodeUnknownEffect(AccountRows)(rows)

          return Option.map(Arr.head(accounts), ({ id }) => id)
        },
        Effect.mapError(cause => new StaffReadError({ cause })),
      ),
      hasAdmin: sql`SELECT 1 FROM users WHERE role=${adminRole} LIMIT 1`.pipe(
        Effect.map(rows => rows.length > 0),
        Effect.mapError(cause => new StaffReadError({ cause })),
        Effect.withSpan('StaffReader.hasAdmin'),
      ),
      hasOtherAdmin: Effect.fn('StaffReader.hasOtherAdmin')(
        function* (userId) {
          const rows =
            yield* sql`SELECT 1 FROM users WHERE role=${adminRole} AND id<>${userId} AND deletion_requested_at IS NULL LIMIT 1`

          return rows.length > 0
        },
        Effect.mapError(cause => new StaffReadError({ cause })),
      ),
    })
  }),
)
