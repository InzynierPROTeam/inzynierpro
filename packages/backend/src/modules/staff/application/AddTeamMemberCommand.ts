import type { Email } from '@inzpro/domain/common/email'
import { teamManagePermission, type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { addTeamMemberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { AccessActor } from '../domain/AccessChange.js'
import * as StaffAccessPolicy from '../domain/StaffAccessPolicy.js'
import { StaffAccessReader } from './ports/StaffAccessReader.js'
import { TeamReader } from './ports/TeamReader.js'
import { StaffAccess } from './StaffAccess.js'
import * as StaffAccessSaving from './StaffAccessSaving.js'
import { StaffAccountNotFound } from './StaffApplicationErrors.js'
import { StaffChanges } from './StaffChanges.js'

type Input = {
  readonly actorId: UserId
  readonly email: Email
  readonly access: UserAccess
}

export const execute = Effect.fn('Staff.AddTeamMemberCommand.execute')(function* ({
  actorId,
  email,
  access,
}: Input) {
  const staffAccess = yield* StaffAccess
  const staffAccessReader = yield* StaffAccessReader
  const staffChanges = yield* StaffChanges
  const teamReader = yield* TeamReader
  const transaction = yield* Transaction

  const add = staffChanges.perform(
    actorId,
    teamManagePermission,
    Effect.gen(function* () {
      const account = yield* staffAccessReader.findAccountIdByEmail(email)

      if (Option.isNone(account)) {
        return yield* new StaffAccountNotFound()
      }

      yield* StaffAccessPolicy.authorizeAddition({
        actor: yield* staffAccess.accessOf(actorId),
        current: yield* staffAccess.accessOf(account.value),
        next: access,
      })
      yield* StaffAccessSaving.save({
        userId: account.value,
        access,
        actor: AccessActor.Account({ userId: actorId }),
      })

      return account.value
    }),
    userId => ({ operation: addTeamMemberOperation, targetId: userId }),
  )

  return yield* transaction.run(
    Effect.gen(function* () {
      const userId = yield* add

      return yield* Effect.fromOption(yield* teamReader.findMember(userId))
    }),
  )
}, InfrastructureError.wrap('AddTeamMemberCommand'))
