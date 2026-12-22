import { Permission } from '@inzpro/domain/common/permission'
import { adminRole, UserRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { advisoryLockKey } from '~backend/database/AdvisoryLock.js'
import * as Table from '~backend/database/Table.js'
import { users } from '~backend/database/tables/identity.js'
import {
  staffAccessChanges,
  staffActivity,
  staffPermissions,
} from '~backend/database/tables/staff.js'

const accounts = users.as('u')

const grants = staffPermissions.as('p')

const accessRow = Table.select({
  ...accounts.pick('role'),
  permission: Table.nullable(grants.permission),
})

const accountId = Table.select(users.pick('id'))

const existingRow = Schema.Struct({})

export const makeStaffStatements = (sql: SqlClient.SqlClient) => ({
  findAccess: SqlSchema.findAll({
    Request: UserId,
    Result: accessRow.Result,
    execute: userId => sql`
      SELECT ${accessRow.columns}
      FROM ${accounts}
      LEFT JOIN ${grants} ON ${grants.userId} = ${accounts.id}
      WHERE ${accounts.id} = ${userId}
        AND ${accounts.deletionRequestedAt} IS NULL
      ORDER BY ${grants.permission}
    `,
  }),
  findAccountIdByEmail: SqlSchema.findOneOption({
    Request: Schema.String,
    Result: accountId.Result,
    execute: email => sql`
      SELECT ${accountId.columns}
      FROM ${users}
      WHERE ${users.email} = ${email}
        AND ${users.deletionRequestedAt} IS NULL
      LIMIT 1
    `,
  }),
  findAdmin: SqlSchema.findOneOption({
    Request: Schema.Void,
    Result: existingRow,
    execute: () => sql`
      SELECT 1
      FROM ${users}
      WHERE ${users.role} = ${adminRole}
      LIMIT 1
    `,
  }),
  findOtherAdmin: SqlSchema.findOneOption({
    Request: UserId,
    Result: existingRow,
    execute: userId => sql`
      SELECT 1
      FROM ${users}
      WHERE ${users.role} = ${adminRole}
        AND ${users.id} <> ${userId}
        AND ${users.deletionRequestedAt} IS NULL
      LIMIT 1
    `,
  }),
  lockStaffManagement: SqlSchema.void({
    Request: Schema.Void,
    execute: () =>
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${advisoryLockKey('staff-management')}, 0))`,
  }),
  addActivity: SqlSchema.void({
    Request: staffActivity.insertSchema(
      'actorKind',
      'actorUserId',
      'operation',
      'targetUserId',
      'resourceId',
      'occurredAt',
    ),
    execute: values => sql`
      INSERT INTO ${staffActivity} ${sql.insert(values)}
    `,
  }),
  changeRole: SqlSchema.void({
    Request: Schema.Struct({ userId: UserId, role: UserRole }),
    execute: ({ userId, role }) => sql`
      UPDATE ${users}
      SET ${Table.names(users.role)} = ${role}
      WHERE ${users.id} = ${userId}
    `,
  }),
  addPermission: SqlSchema.void({
    Request: staffPermissions.insertSchema('userId', 'permission', 'createdAt'),
    execute: values => sql`
      INSERT INTO ${staffPermissions} ${sql.insert(values)}
      ON CONFLICT DO NOTHING
    `,
  }),
  deletePermission: SqlSchema.void({
    Request: Schema.Struct({ userId: UserId, permission: Permission }),
    execute: ({ userId, permission }) => sql`
      DELETE FROM ${staffPermissions}
      WHERE ${staffPermissions.userId} = ${userId}
        AND ${staffPermissions.permission} = ${permission}
    `,
  }),
  addAccessChange: SqlSchema.void({
    Request: staffAccessChanges.insertSchema(
      'actorKind',
      'actorUserId',
      'targetUserId',
      'item',
      'change',
      'changedAt',
    ),
    execute: values => sql`
      INSERT INTO ${staffAccessChanges} ${sql.insert(values)}
    `,
  }),
  deletePermissions: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${staffPermissions}
      WHERE ${staffPermissions.userId} = ${userId}
    `,
  }),
  anonymizeAccessActor: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      UPDATE ${staffAccessChanges}
      SET ${Table.names(staffAccessChanges.actorUserId)} = NULL
      WHERE ${staffAccessChanges.actorUserId} = ${userId}
    `,
  }),
  anonymizeAccessTarget: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      UPDATE ${staffAccessChanges}
      SET ${Table.names(staffAccessChanges.targetUserId)} = NULL
      WHERE ${staffAccessChanges.targetUserId} = ${userId}
    `,
  }),
})
