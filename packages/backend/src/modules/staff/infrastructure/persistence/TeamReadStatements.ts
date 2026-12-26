import { Uuid } from '@inzpro/domain/common/id'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { teamRoles } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { occurredAtColumn } from '@inzpro/domain/modules/staff/staff-activity'
import {
  accessChangedAtColumn,
  teamEmailColumn,
  teamNameColumn,
} from '@inzpro/domain/modules/staff/team'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { users } from '~backend/database/tables/identity.js'
import {
  staffAccessChanges,
  staffActivity,
  staffPermissions,
} from '~backend/database/tables/staff.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const members = users.as('u')

const actors = users.as('a')

const targets = users.as('t')

const activities = staffActivity.as('s')

const accessChanges = staffAccessChanges.as('c')

const actorColumns = {
  actorUserId: Table.nullable(actors.id),
  actorName: Table.nullable(actors.name),
  actorEmail: Table.nullable(actors.email),
}

export const memberAccount = Table.select({
  userId: members.id,
  ...members.pick('name', 'email', 'image', 'role'),
})

const grantedPermission = Table.select(staffPermissions.pick('userId', 'permission'))

export const activityRecord = Table.select({
  ...activities.pick('id', 'operation', 'occurredAt', 'actorKind'),
  targetId: Table.expression(
    Schema.OptionFromNullOr(Uuid),
  )`COALESCE(${targets.id}, ${activities.resourceId})`,
  ...actorColumns,
})

const accessChangeRecord = Table.select({
  ...accessChanges.pick('id', 'item', 'change', 'changedAt', 'actorKind'),
  ...actorColumns,
})

const likePattern = (search: string) => `%${search.replaceAll(/[\\%_]/g, '\\$&')}%`

const ActivityFilter = Schema.Struct({ actorId: Schema.Option(UserId) })

const MemberFilter = Schema.Struct({ search: Schema.String })

export const makeTeamReadStatements = (sql: SqlClient.SqlClient) => {
  const activitiesWithActors = sql`
    FROM ${activities}
    LEFT JOIN ${actors} ON ${actors.id} = ${activities.actorUserId}
      AND ${actors.deletionRequestedAt} IS NULL
  `

  const byActor = ({ actorId }: typeof ActivityFilter.Encoded) =>
    Option.isSome(actorId) ? sql`${actors.id} = ${actorId.value}` : sql`TRUE`

  const teamMembers = ({ search }: typeof MemberFilter.Encoded) => {
    const pattern = likePattern(search)

    const matches = search
      ? sql`(${members.name} ILIKE ${pattern} OR ${members.email} ILIKE ${pattern})`
      : sql`TRUE`

    return sql`
      ${members.deletionRequestedAt} IS NULL
      AND ${members.role} IN ${sql.in(teamRoles)}
      AND ${matches}
    `
  }

  return {
    paginateMembers: offsetQuery(sql, {
      Request: MemberFilter,
      Result: memberAccount.Result,
      sort: {
        columns: {
          [teamNameColumn]: sql`lower(${members.name})`,
          [teamEmailColumn]: members.email,
        },
        defaultColumn: teamNameColumn,
        uniqueColumn: members.id,
      },
      rows: filter => sql`
        SELECT ${memberAccount.columns}
        FROM ${members}
        WHERE ${teamMembers(filter)}
      `,
    }),
    paginateActivity: offsetQuery(sql, {
      Request: ActivityFilter,
      Result: activityRecord.Result,
      sort: {
        columns: { [occurredAtColumn]: activities.occurredAt },
        defaultColumn: occurredAtColumn,
        uniqueColumn: activities.id,
        defaultDirection: descendingSort,
      },
      rows: filter => sql`
        SELECT ${activityRecord.columns}
        ${activitiesWithActors}
        LEFT JOIN ${targets} ON ${targets.id} = ${activities.targetUserId}
          AND ${targets.deletionRequestedAt} IS NULL
        WHERE ${byActor(filter)}
      `,
    }),
    paginateHistory: offsetQuery(sql, {
      Request: UserId,
      Result: accessChangeRecord.Result,
      sort: {
        columns: { [accessChangedAtColumn]: accessChanges.changedAt },
        defaultColumn: accessChangedAtColumn,
        uniqueColumn: accessChanges.id,
        defaultDirection: descendingSort,
      },
      rows: userId => sql`
        SELECT ${accessChangeRecord.columns}
        FROM ${accessChanges}
        LEFT JOIN ${actors} ON ${actors.id} = ${accessChanges.actorUserId}
          AND ${actors.deletionRequestedAt} IS NULL
        WHERE ${accessChanges.targetUserId} = ${userId}
      `,
    }),
    findMember: SqlSchema.findOneOption({
      Request: UserId,
      Result: memberAccount.Result,
      execute: userId => sql`
        SELECT ${memberAccount.columns}
        FROM ${members}
        WHERE ${members.id} = ${userId}
          AND ${members.deletionRequestedAt} IS NULL
          AND (
            ${members.role} IN ${sql.in(teamRoles)}
            OR EXISTS (
              SELECT 1
              FROM ${accessChanges}
              WHERE ${accessChanges.targetUserId} = ${members.id}
            )
          )
        LIMIT 1
      `,
    }),
    findPermissions: SqlSchema.findAll({
      Request: Schema.Array(UserId),
      Result: grantedPermission.Result,
      execute: userIds => sql`
        SELECT ${grantedPermission.columns}
        FROM ${staffPermissions}
        WHERE ${staffPermissions.userId} IN ${sql.in(userIds)}
        ORDER BY ${staffPermissions.permission}
      `,
    }),
  }
}
