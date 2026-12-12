import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Email } from '@inzpro/domain/common/email'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { Permission } from '@inzpro/domain/common/permission'
import { teamRoles, UserRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  AccessChangeKind,
  accountActor,
  bootstrapActor,
  deletedActor,
  seedActor,
  StaffAccessChangeId,
  StoredAccessActor,
  StaffAccessItem,
} from '@inzpro/domain/modules/staff/staff-access-change'
import {
  accessChangedAtColumn,
  teamEmailColumn,
  teamNameColumn,
} from '@inzpro/domain/modules/staff/team'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeOffsetPaginator, mapOffsetPage } from '~api/lib/offset-pagination.js'

import { StaffReadError } from '../application/errors.js'
import { TeamReader } from '../application/team.reader.js'
import type { AccessHistoryActor, TeamMember } from '../domain/staff.model.js'

const AccountRows = Schema.Array(
  Schema.Struct({
    userId: UserId,
    name: Schema.String,
    email: Email,
    image: Schema.NullOr(Schema.String),
    role: UserRole,
  }),
)

const PermissionRows = Schema.Array(Schema.Struct({ userId: UserId, permission: Permission }))

const HistoryRows = Schema.Array(
  Schema.Struct({
    id: StaffAccessChangeId,
    item: StaffAccessItem,
    change: AccessChangeKind,
    changedAt: DateTimeUtc,
    actorKind: StoredAccessActor,
    actorUserId: Schema.NullOr(UserId),
    actorName: Schema.NullOr(Schema.String),
    actorEmail: Schema.NullOr(Email),
  }),
)

const likePattern = (search: string) => `%${search.replaceAll(/[\\%_]/g, '\\$&')}%`

const historyActor = (row: (typeof HistoryRows.Type)[number]): AccessHistoryActor => {
  if (row.actorKind === bootstrapActor || row.actorKind === seedActor) {
    return { kind: row.actorKind }
  }

  if (row.actorUserId === null || row.actorName === null || row.actorEmail === null) {
    return { kind: deletedActor }
  }

  return {
    kind: accountActor,
    userId: row.actorUserId,
    name: row.actorName,
    email: row.actorEmail,
  }
}

export const TeamReaderLive = Layer.effect(
  TeamReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const paginateMembers = makeOffsetPaginator(sql, {
      columns: {
        [teamNameColumn]: sql`lower(u.name)`,
        [teamEmailColumn]: sql`u.email`,
      },
      defaultColumn: teamNameColumn,
      uniqueColumn: sql`u.id`,
    })

    const paginateHistory = makeOffsetPaginator(sql, {
      columns: { [accessChangedAtColumn]: sql`c.changed_at` },
      defaultColumn: accessChangedAtColumn,
      uniqueColumn: sql`c.id`,
      defaultDirection: descendingSort,
    })

    const withPermissions = Effect.fnUntraced(function* (accounts: typeof AccountRows.Type) {
      const userIds = accounts.map(({ userId }) => userId)

      const rows = Arr.isReadonlyArrayNonEmpty(userIds)
        ? yield* sql`SELECT user_id,permission FROM staff_permissions WHERE user_id IN ${sql.in(userIds)} ORDER BY permission`
        : []

      const permissions = yield* Schema.decodeUnknownEffect(PermissionRows)(rows)

      return accounts.map((account): TeamMember => ({
        ...account,
        image: Option.fromNullOr(account.image),
        permissions: permissions
          .filter(({ userId }) => userId === account.userId)
          .map(({ permission }) => permission),
      }))
    })

    return TeamReader.of({
      members: Effect.fn('TeamReader.members')(
        function* (request) {
          const pattern = likePattern(request.search ?? '')

          const matches = request.search
            ? sql`(u.name ILIKE ${pattern} OR u.email ILIKE ${pattern})`
            : sql`TRUE`

          const members = sql`u.deletion_requested_at IS NULL
 AND u.role IN ${sql.in(teamRoles)} AND ${matches}`

          const page = yield* paginateMembers(request, {
            count: sql`SELECT count(*)::integer AS total FROM users u WHERE ${members}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT u.id AS user_id,u.name,u.email,u.image,u.role FROM users u
 WHERE ${members} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(AccountRows)),
              ),
          })

          return { ...page, data: yield* withPermissions(page.data) }
        },
        Effect.mapError(cause => new StaffReadError({ cause })),
      ),
      member: Effect.fn('TeamReader.member')(
        function* (userId) {
          const rows = yield* sql`SELECT u.id AS user_id,u.name,u.email,u.image,u.role FROM users u
 WHERE u.id=${userId} AND u.deletion_requested_at IS NULL
 AND (u.role IN ${sql.in(teamRoles)}
 OR EXISTS (SELECT 1 FROM staff_access_changes c WHERE c.target_user_id=u.id)) LIMIT 1`

          const accounts = yield* Schema.decodeUnknownEffect(AccountRows)(rows)

          return Arr.head(yield* withPermissions(accounts))
        },
        Effect.mapError(cause => new StaffReadError({ cause })),
      ),
      accessHistory: Effect.fn('TeamReader.accessHistory')(
        function* (userId, request) {
          const page = yield* paginateHistory(request, {
            count: sql`SELECT count(*)::integer AS total FROM staff_access_changes c WHERE c.target_user_id=${userId}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT c.id,c.item,c.change,c.changed_at,c.actor_kind,
 a.id AS actor_user_id,a.name AS actor_name,a.email AS actor_email
 FROM staff_access_changes c
 LEFT JOIN users a ON a.id=c.actor_user_id AND a.deletion_requested_at IS NULL
 WHERE c.target_user_id=${userId} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(HistoryRows)),
              ),
          })

          return mapOffsetPage(page, row => ({
            id: row.id,
            item: row.item,
            change: row.change,
            actor: historyActor(row),
            changedAt: row.changedAt,
          }))
        },
        Effect.mapError(cause => new StaffReadError({ cause })),
      ),
    })
  }),
)
