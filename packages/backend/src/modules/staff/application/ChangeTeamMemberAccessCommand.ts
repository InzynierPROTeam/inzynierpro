import { teamManagePermission, type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { changeTeamMemberAccessOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { TeamReader } from './ports/TeamReader.js'
import { StaffChanges } from './StaffChanges.js'
import * as TeamAccessReplacement from './TeamAccessReplacement.js'

type Input = {
  readonly actorId: UserId
  readonly userId: UserId
  readonly access: UserAccess
}

export const execute = Effect.fn('Staff.ChangeTeamMemberAccessCommand.execute')(function* (
  input: Input,
) {
  const staffChanges = yield* StaffChanges
  const teamReader = yield* TeamReader
  const transaction = yield* Transaction

  const change = staffChanges.perform(
    input.actorId,
    teamManagePermission,
    TeamAccessReplacement.replace(input),
    () => ({ operation: changeTeamMemberAccessOperation, targetId: input.userId }),
  )

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* change

      return yield* Effect.fromOption(yield* teamReader.findMember(input.userId))
    }),
  )
}, InfrastructureError.wrap('ChangeTeamMemberAccessCommand'))
