import { type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { accessAdded } from '@inzpro/domain/modules/staff/staff-access-change'
import { DateTime, Effect, Option } from 'effect'

import { accessAuthor, accessChanges, isPermission } from '../domain/staff-access.rules.js'
import type { AccessActor } from '../domain/staff.model.js'
import { StaffReader } from './staff.reader.js'
import { StaffRepository } from './staff.repository.js'

export const saveStaffAccess = Effect.fn('Staff.saveStaffAccess')(function* (
  userId: UserId,
  access: UserAccess,
  actor: AccessActor,
) {
  const staffReader = yield* StaffReader
  const staffRepository = yield* StaffRepository
  const changes = accessChanges(yield* staffReader.accessOf(userId), access)

  if (changes.length === 0) {
    return
  }

  const author = accessAuthor(actor)
  const changedAt = yield* DateTime.now

  yield* staffRepository.changeRole(userId, access.role)

  for (const { item, change } of changes) {
    if (isPermission(item)) {
      const grant = { userId, permission: item }

      yield* change === accessAdded
        ? staffRepository.addPermission(grant, changedAt)
        : staffRepository.deletePermission(grant)
    }

    yield* staffRepository.addAccessChange({
      ...author,
      targetUserId: Option.some(userId),
      item,
      change,
      changedAt,
    })
  }
})
