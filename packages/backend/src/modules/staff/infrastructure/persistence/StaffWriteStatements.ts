import { Permission } from '@inzpro/domain/common/permission'
import { UserRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { users } from '~backend/database/tables/identity.js'
import {
  staffAccessChanges,
  staffActivity,
  staffPermissions,
} from '~backend/database/tables/staff.js'
import { advisoryLockKey } from '~backend/runtime/database/AdvisoryLock.js'
import * as Table from '~backend/runtime/database/Table.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

const outsideTransaction = () =>
  new InfrastructureError({
    service: 'StaffRepository',
    cause: 'Staff access can be locked only in a transaction',
  })

export const makeStaffWriteStatements = (sql: SqlClient.SqlClient) => ({
  lockAccess: () =>
    Effect.serviceOption(sql.transactionService).pipe(
      Effect.filterOrFail(Option.isSome, outsideTransaction),
      Effect.andThen(
        sql`SELECT pg_advisory_xact_lock(hashtextextended(${advisoryLockKey('staff-management')}, 0))`,
      ),
    ),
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
