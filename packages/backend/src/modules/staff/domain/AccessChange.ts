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
  type AccessChangeKind,
  type StaffAccessItem,
  type StoredAccessActor,
} from '@inzpro/domain/modules/staff/staff-access-change'
import { Data, type DateTime, Option, Schema } from 'effect'

export type AccessActor = Data.TaggedEnum<{
  Account: { readonly userId: UserId }
  Bootstrap: Record<never, never>
  Seed: Record<never, never>
}>

export const AccessActor = Data.taggedEnum<AccessActor>()

type AccessAuthor = {
  readonly actorKind: StoredAccessActor
  readonly actorUserId: Option.Option<UserId>
}

export type AccessChange = {
  readonly item: StaffAccessItem
  readonly change: AccessChangeKind
}

export type AccessChangeRecord = AccessChange &
  AccessAuthor & {
    readonly targetUserId: Option.Option<UserId>
    readonly changedAt: DateTime.Utc
  }

export type PermissionGrant = {
  readonly userId: UserId
  readonly permission: Permission
}

export const isPermission = Schema.is(Permission)

export const accessAuthor = AccessActor.$match({
  Account: ({ userId }): AccessAuthor => ({
    actorKind: accountActor,
    actorUserId: Option.some(userId),
  }),
  Bootstrap: (): AccessAuthor => ({ actorKind: bootstrapActor, actorUserId: Option.none() }),
  Seed: (): AccessAuthor => ({ actorKind: seedActor, actorUserId: Option.none() }),
})

const heldItems = (access: UserAccess): ReadonlyArray<StaffAccessItem> => {
  if (!isTeamRole(access.role)) {
    return []
  }

  return staffAccessItems.filter(
    item =>
      item === access.role ||
      (!isAdmin(access) && access.permissions.some(permission => permission === item)),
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
