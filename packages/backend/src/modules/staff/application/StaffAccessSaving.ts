import { noTeamAccess, type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { accessAdded } from '@inzpro/domain/modules/staff/staff-access-change'
import { DateTime, Effect, Option } from 'effect'

import {
  type AccessActor,
  accessAuthor,
  accessChanges,
  isPermission,
} from '../domain/AccessChange.js'
import type { StaffAccessReader } from './ports/StaffAccessReader.js'
import type { StaffRepository } from './ports/StaffRepository.js'

type Ports = {
  readonly staffAccessReader: typeof StaffAccessReader.Service
  readonly staffRepository: typeof StaffRepository.Service
}

type Input = {
  readonly userId: UserId
  readonly access: UserAccess
  readonly actor: AccessActor
}

export const save = Effect.fn('StaffAccessSaving.save')(function* (
  { staffAccessReader, staffRepository }: Ports,
  { userId, access, actor }: Input,
) {
  const current = Option.getOrElse(yield* staffAccessReader.findAccess(userId), () => noTeamAccess)
  const changes = accessChanges(current, access)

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
