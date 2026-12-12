import { type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'

import { accessChanges } from '../domain/staff-access.rules.js'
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

  yield* staffRepository.saveAccess({
    userId,
    access,
    changes,
    actor,
    changedAt: yield* DateTime.now,
  })
})
