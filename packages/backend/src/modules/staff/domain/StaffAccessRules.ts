import { Permission, type UserAccess } from '@inzpro/domain/common/permission'
import { isAdmin, isTeamRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  accessAdded,
  accessRemoved,
  accountActor,
  bootstrapActor,
  seedActor,
  staffAccessItems,
  type StaffAccessItem,
  type StoredAccessActor,
} from '@inzpro/domain/modules/staff/staff-access-change'
import { type DateTime, Option, Schema } from 'effect'

import {
  AccessActor,
  type AccessChange,
  type StaffActivity,
  type StaffActivityRecord,
} from './staff.model.js'

export const isPermission = Schema.is(Permission)

type AccessAuthor = {
  readonly actorKind: StoredAccessActor
  readonly actorUserId: Option.Option<UserId>
}

export const accessAuthor = AccessActor.$match({
  Account: ({ userId }): AccessAuthor => ({
    actorKind: accountActor,
    actorUserId: Option.some(userId),
  }),
  Bootstrap: (): AccessAuthor => ({ actorKind: bootstrapActor, actorUserId: Option.none() }),
  Seed: (): AccessAuthor => ({ actorKind: seedActor, actorUserId: Option.none() }),
})

export const activityRecord = (
  activity: StaffActivity,
  occurredAt: DateTime.Utc,
): StaffActivityRecord => {
  const actorUserId = Option.fromNullishOr('actorId' in activity ? activity.actorId : null)

  return {
    actorKind: Option.isSome(actorUserId) ? accountActor : bootstrapActor,
    actorUserId,
    operation: activity.operation,
    targetUserId: Option.fromNullishOr('targetId' in activity ? activity.targetId : null),
    resourceId: Option.fromNullishOr('resourceId' in activity ? activity.resourceId : null),
    occurredAt,
  }
}

const heldItems = (access: UserAccess): ReadonlyArray<StaffAccessItem> => {
  if (!isTeamRole(access.role)) {
    return []
  }

  return staffAccessItems.filter(
    item => item === access.role || (!isAdmin(access) && access.permissions.some(p => p === item)),
  )
}

export const accessChanges = (
  current: UserAccess,
  next: UserAccess,
): ReadonlyArray<AccessChange> => {
  const held = heldItems(current)
  const wanted = heldItems(next)

  return staffAccessItems.flatMap((item): ReadonlyArray<AccessChange> => {
    const isHeld = held.includes(item)

    if (isHeld === wanted.includes(item)) {
      return []
    }

    return [{ item, change: isHeld ? accessRemoved : accessAdded }]
  })
}

export const touchesAdmin = (current: UserAccess, next: UserAccess) =>
  isAdmin(current) || isAdmin(next)

export const endsAdministration = (current: UserAccess, next: UserAccess) =>
  isAdmin(current) && !isAdmin(next)
