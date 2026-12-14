import { noTeamAccess, type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { StaffAccessService } from '~api/modules/staff/application/save-staff-access.service.js'
import { StaffRepository } from '~api/modules/staff/application/staff.repository.js'
import { AccessActor } from '~api/modules/staff/domain/staff.model.js'

import { runFixture } from './run-fixture.js'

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
