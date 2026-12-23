import type { Email } from '@inzpro/domain/common/email'
import { adminRole } from '@inzpro/domain/common/role'
import { bootstrapStaffOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { AccessActor } from '../domain/AccessChange.js'
import { StaffAccessReader } from './ports/StaffAccessReader.js'
import { StaffRepository } from './ports/StaffRepository.js'
import * as StaffAccessSaving from './StaffAccessSaving.js'
import { StaffAccountMissing, StaffAlreadyBootstrapped } from './StaffApplicationErrors.js'
import { StaffChanges } from './StaffChanges.js'

export const execute = Effect.fn('BootstrapStaffCommand.execute')(function* (email: Email) {
  const staffAccessReader = yield* StaffAccessReader
  const staffChanges = yield* StaffChanges
  const staffRepository = yield* StaffRepository
  const transaction = yield* Transaction

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffChanges.lockAccess

      if (yield* staffAccessReader.hasAdmin) {
        return yield* new StaffAlreadyBootstrapped()
      }

      const account = yield* staffAccessReader.findAccountIdByEmail(email)

      if (Option.isNone(account)) {
        return yield* new StaffAccountMissing()
      }

      yield* StaffAccessSaving.save(
        { staffAccessReader, staffRepository },
        {
          userId: account.value,
          access: { role: adminRole, permissions: [] },
          actor: AccessActor.Bootstrap(),
        },
      )
      yield* staffChanges.record({ operation: bootstrapStaffOperation, targetId: account.value })

      return { userId: account.value }
    }),
  )
})
