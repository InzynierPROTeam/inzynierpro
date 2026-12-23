import type { Email } from '@inzpro/domain/common/email'
import { teamManagePermission, type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { addTeamMemberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { AccessActor } from '../domain/AccessChange.js'
import * as StaffAccessPolicy from '../domain/StaffAccessPolicy.js'
import { StaffAccessReader } from './ports/StaffAccessReader.js'
import { StaffRepository } from './ports/StaffRepository.js'
import { StaffAccess } from './StaffAccess.js'
import * as StaffAccessSaving from './StaffAccessSaving.js'
import { StaffAccountMissing } from './StaffApplicationErrors.js'
import { StaffChanges } from './StaffChanges.js'

type Input = {
  readonly actorId: UserId
  readonly email: Email
  readonly access: UserAccess
}

export const execute = Effect.fn('AddTeamMemberCommand.execute')(function* ({
  actorId,
  email,
  access,
}: Input) {
  const staffAccess = yield* StaffAccess
  const staffAccessReader = yield* StaffAccessReader
  const staffChanges = yield* StaffChanges
  const staffRepository = yield* StaffRepository
  const transaction = yield* Transaction

  return yield* transaction.run(
    staffChanges.perform(
      actorId,
      teamManagePermission,
      Effect.gen(function* () {
        const account = yield* staffAccessReader.findAccountIdByEmail(email)

        if (Option.isNone(account)) {
          return yield* new StaffAccountMissing()
        }

        yield* StaffAccessPolicy.authorizeAddition({
          actor: yield* staffAccess.accessOf(actorId),
          current: yield* staffAccess.accessOf(account.value),
          next: access,
        })
        yield* StaffAccessSaving.save(
          { staffAccessReader, staffRepository },
          { userId: account.value, access, actor: AccessActor.Account({ userId: actorId }) },
        )

        return account.value
      }),
      userId => ({ operation: addTeamMemberOperation, targetId: userId }),
    ),
  )
})
