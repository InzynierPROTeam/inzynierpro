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

export const checkPermission = Effect.fn('Staff.checkPermission')(function* (
  staffReader: typeof StaffReader.Service,
  userId: UserId,
  permission: Permission,
) {
  if (!hasPermission(yield* staffReader.accessOf(userId), permission)) {
    return yield* new StaffPermissionMissing({ permission })
  }
})

export const requirePermission = Effect.fn('Staff.requirePermission')(
  (userId: UserId, permission: Permission) =>
    StaffReader.use(reader => checkPermission(reader, userId, permission)),
)

export const requireContentAccess = Effect.fn('Staff.requireContentAccess')(function* (
  userId: UserId,
) {
  const staffReader = yield* StaffReader

  if (!hasContentAccess(yield* staffReader.accessOf(userId))) {
    return yield* new StaffPermissionMissing({ permission: contentEditPermission })
  }
})

export const checkAdmin = Effect.fn('Staff.checkAdmin')(function* (
  staffReader: typeof StaffReader.Service,
  userId: UserId,
) {
  if (!isAdmin(yield* staffReader.accessOf(userId))) {
    return yield* new AdminRoleMissing()
  }
})

export const requireAdmin = (userId: UserId) =>
  StaffReader.use(reader => checkAdmin(reader, userId))
