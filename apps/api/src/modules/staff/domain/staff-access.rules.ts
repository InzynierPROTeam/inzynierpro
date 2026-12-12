import { type UserAccess } from '@inzpro/domain/common/permission'
import { isAdmin, isTeamRole } from '@inzpro/domain/common/role'
import {
  accessAdded,
  accessRemoved,
  staffAccessItems,
  type StaffAccessItem,
} from '@inzpro/domain/modules/staff/staff-access-change'

import type { AccessChange } from './staff.model.js'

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
