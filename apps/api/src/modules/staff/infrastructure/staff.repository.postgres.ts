import { Permission } from '@inzpro/domain/common/permission'
import {
  accessAdded,
  accountActor,
  bootstrapActor,
  seedActor,
} from '@inzpro/domain/modules/staff/staff-access-change'
import { DateTime, Effect, Layer, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

import { StaffWriteError } from '../application/errors.js'
import { StaffRepository } from '../application/staff.repository.js'
import { AccessActor } from '../domain/staff.model.js'

const staffManagementLock = 'staff-management'

const isPermission = Schema.is(Permission)

export const StaffRepositoryLive = Layer.effect(
  StaffRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return StaffRepository.of({
      lockStaffManagement: sql`SELECT pg_advisory_xact_lock(hashtext(${staffManagementLock}))`.pipe(
        Effect.asVoid,
        Effect.mapError(cause => new StaffWriteError({ cause })),
        Effect.withSpan('StaffRepository.lockStaffManagement'),
      ),
      recordActivity: Effect.fn('StaffRepository.recordActivity')(
        function* (activity) {
          const { operation } = activity
          const actorId = 'actorId' in activity ? activity.actorId : null
          const kind = actorId === null ? bootstrapActor : accountActor
          const targetId = 'targetId' in activity ? activity.targetId : null
          const resourceId = 'resourceId' in activity ? activity.resourceId : null
          const occurredAt = DateTime.formatIso(yield* DateTime.now)
          yield* sql`INSERT INTO staff_activity (actor_kind,actor_user_id,operation,target_user_id,resource_id,occurred_at)
 VALUES (${kind},${actorId},${operation},${targetId},${resourceId},${occurredAt})`
        },
        Effect.mapError(cause => new StaffWriteError({ cause })),
      ),
      saveAccess: Effect.fn('StaffRepository.saveAccess')(
        function* ({ userId, access, changes, actor, changedAt }) {
          const { kind, actorUserId } = AccessActor.$match(actor, {
            Account: account => ({ kind: accountActor, actorUserId: account.userId }),
            Bootstrap: () => ({ kind: bootstrapActor, actorUserId: null }),
            Seed: () => ({ kind: seedActor, actorUserId: null }),
          })

          const changedAtIso = DateTime.formatIso(changedAt)

          yield* sql`UPDATE users SET role=${access.role} WHERE id=${userId}`

          for (const { item, change } of changes) {
            if (isPermission(item)) {
              yield* change === accessAdded
                ? sql`INSERT INTO staff_permissions (user_id,permission,created_at) VALUES (${userId},${item},${changedAtIso}) ON CONFLICT DO NOTHING`
                : sql`DELETE FROM staff_permissions WHERE user_id=${userId} AND permission=${item}`
            }

            yield* sql`INSERT INTO staff_access_changes (actor_kind,actor_user_id,target_user_id,item,change,changed_at)
 VALUES (${kind},${actorUserId},${userId},${item},${change},${changedAtIso})`
          }
        },
        Effect.mapError(cause => new StaffWriteError({ cause })),
      ),
      removeAccount: Effect.fn('StaffRepository.removeAccount')(
        function* (userId) {
          yield* sql`DELETE FROM staff_permissions WHERE user_id=${userId}`
          yield* sql`UPDATE staff_access_changes SET actor_user_id=NULL WHERE actor_user_id=${userId}`
          yield* sql`UPDATE staff_access_changes SET target_user_id=NULL WHERE target_user_id=${userId}`
        },
        Effect.mapError(cause => new StaffWriteError({ cause })),
      ),
    })
  }),
)
