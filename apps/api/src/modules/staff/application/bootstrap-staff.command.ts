import type { Email } from '@inzpro/domain/common/email'
import { adminRole } from '@inzpro/domain/common/role'
import { bootstrapStaffOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { StaffAccountMissing, StaffAlreadyBootstrapped } from '../domain/errors.js'
import { AccessActor } from '../domain/staff.model.js'
import { saveStaffAccess } from './save-staff-access.service.js'
import { recordStaffActivity } from './staff-activity.service.js'
import { StaffReader } from './staff.reader.js'
import { StaffRepository } from './staff.repository.js'

export const bootstrapStaff = Effect.fn('Staff.bootstrapStaff')(function* (email: Email) {
  const transaction = yield* Transaction
  const staffReader = yield* StaffReader
  const staffRepository = yield* StaffRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffRepository.lockStaffManagement

      if (yield* staffReader.hasAdmin) {
        return yield* new StaffAlreadyBootstrapped()
      }

      const account = yield* staffReader.accountIdByEmail(email)

      if (Option.isNone(account)) {
        return yield* new StaffAccountMissing()
      }

      yield* saveStaffAccess(
        account.value,
        { role: adminRole, permissions: [] },
        AccessActor.Bootstrap(),
      )

      yield* recordStaffActivity({
        operation: bootstrapStaffOperation,
        targetId: account.value,
      })

      return { userId: account.value }
    }),
  )
})
