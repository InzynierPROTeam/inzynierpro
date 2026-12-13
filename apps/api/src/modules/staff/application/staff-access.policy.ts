import {
  contentEditPermission,
  hasContentAccess,
  hasPermission,
  type Permission,
} from '@inzpro/domain/common/permission'
import { isAdmin } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { AdminRoleMissing, StaffPermissionMissing } from '../domain/errors.js'
import { StaffReader } from './staff.reader.js'

export const requirePermission = Effect.fn('Staff.requirePermission')(function* (
  userId: UserId,
  permission: Permission,
) {
  const staffReader = yield* StaffReader

  if (!hasPermission(yield* staffReader.accessOf(userId), permission)) {
    return yield* new StaffPermissionMissing({ permission })
  }
})

export const requireContentAccess = Effect.fn('Staff.requireContentAccess')(function* (
  userId: UserId,
) {
  const staffReader = yield* StaffReader

  if (!hasContentAccess(yield* staffReader.accessOf(userId))) {
    return yield* new StaffPermissionMissing({ permission: contentEditPermission })
  }
})

export const requireAdmin = Effect.fn('Staff.requireAdmin')(function* (userId: UserId) {
  const staffReader = yield* StaffReader

  if (!isAdmin(yield* staffReader.accessOf(userId))) {
    return yield* new AdminRoleMissing()
  }
})
