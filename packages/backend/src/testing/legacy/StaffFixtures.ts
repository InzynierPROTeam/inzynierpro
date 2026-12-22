import { noTeamAccess, type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { StaffAccessService } from '~backend/modules/staff/application/SaveStaffAccessService.js'
import { StaffRepository } from '~backend/modules/staff/application/StaffRepository.js'
import { AccessActor } from '~backend/modules/staff/domain/StaffModel.js'

import { runFixture } from './RunFixture.js'

export const setFixtureStaffAccess = (userId: UserId, access: UserAccess, actorId?: UserId) =>
  runFixture(
    Effect.flatMap(Transaction, transaction =>
      transaction.run(
        StaffAccessService.use(staffAccessService =>
          staffAccessService.saveStaffAccess(
            userId,
            access,
            actorId === undefined ? AccessActor.Seed() : AccessActor.Account({ userId: actorId }),
          ),
        ),
      ),
    ),
  )

export const revokeFixtureStaffAccessBefore = <A>(userId: UserId, send: () => Promise<A>) =>
  runFixture(
    Effect.gen(function* () {
      const transaction = yield* Transaction
      const staffRepository = yield* StaffRepository

      const { response } = yield* transaction.run(
        Effect.gen(function* () {
          const staffAccessService = yield* StaffAccessService

          yield* staffRepository.lockStaffManagement

          const sent = send()

          yield* Effect.sleep('500 millis')
          yield* staffAccessService.saveStaffAccess(userId, noTeamAccess, AccessActor.Seed())

          return { response: sent }
        }),
      )

      return yield* Effect.promise(() => response)
    }),
  )
