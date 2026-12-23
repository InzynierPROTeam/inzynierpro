import type { UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'

import { AccessActor } from '../domain/AccessChange.js'
import * as StaffAccessPolicy from '../domain/StaffAccessPolicy.js'
import { StaffAccessReader } from './ports/StaffAccessReader.js'
import { StaffRepository } from './ports/StaffRepository.js'
import { StaffAccess } from './StaffAccess.js'
import * as StaffAccessSaving from './StaffAccessSaving.js'

type Input = {
  readonly actorId: UserId
  readonly userId: UserId
  readonly access: UserAccess
}

export const replace = Effect.fn('TeamAccessReplacement.replace')(function* ({
  actorId,
  userId,
  access,
}: Input) {
  const staffAccess = yield* StaffAccess
  const staffAccessReader = yield* StaffAccessReader
  const staffRepository = yield* StaffRepository

  yield* StaffAccessPolicy.authorizeReplacement({
    actor: yield* staffAccess.accessOf(actorId),
    current: yield* staffAccess.accessOf(userId),
    next: access,
    hasOtherAdmin: yield* staffAccessReader.hasOtherAdmin(userId),
  })
  yield* StaffAccessSaving.save(
    { staffAccessReader, staffRepository },
    { userId, access, actor: AccessActor.Account({ userId: actorId }) },
  )
})
