import type { Email } from '@inzpro/domain/common/email'
import { adminRole } from '@inzpro/domain/common/role'
import { bootstrapStaffOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { StaffAccountMissing, StaffAlreadyBootstrapped } from '../domain/Errors.js'
import { AccessActor } from '../domain/StaffModel.js'
import { StaffAccessService } from './SaveStaffAccessService.js'
import { StaffActivityService } from './StaffActivityService.js'
import { StaffReader } from './StaffReader.js'
import { StaffRepository } from './StaffRepository.js'

export const bootstrapStaff = Effect.fn('Staff.bootstrapStaff')(function* (email: Email) {
  const transaction = yield* Transaction
  const staffReader = yield* StaffReader
  const staffRepository = yield* StaffRepository
  const staffActivityService = yield* StaffActivityService

  return yield* transaction.run(
    Effect.gen(function* () {
      const staffAccessService = yield* StaffAccessService

      yield* staffRepository.lockStaffManagement

      if (yield* staffReader.hasAdmin) {
        return yield* new StaffAlreadyBootstrapped()
      }

      const account = yield* staffReader.accountIdByEmail(email)

      if (Option.isNone(account)) {
        return yield* new StaffAccountMissing()
      }

      yield* staffAccessService.saveStaffAccess(
        account.value,
        { role: adminRole, permissions: [] },
        AccessActor.Bootstrap(),
      )

      yield* staffActivityService.record({
        operation: bootstrapStaffOperation,
        targetId: account.value,
      })

      return { userId: account.value }
    }),
  )
})
