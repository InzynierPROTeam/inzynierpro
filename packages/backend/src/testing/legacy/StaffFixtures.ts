import type { UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { StaffAccessReader } from '~backend/modules/staff/application/ports/StaffAccessReader.js'
import { StaffRepository } from '~backend/modules/staff/application/ports/StaffRepository.js'
import * as StaffAccessSaving from '~backend/modules/staff/application/StaffAccessSaving.js'
import { AccessActor } from '~backend/modules/staff/domain/AccessChange.js'

import { runFixture } from './RunFixture.js'

export const setFixtureStaffAccess = (userId: UserId, access: UserAccess, actorId?: UserId) =>
  runFixture(
    Effect.gen(function* () {
      const staffAccessReader = yield* StaffAccessReader
      const staffRepository = yield* StaffRepository
      const transaction = yield* Transaction

      yield* transaction.run(
        StaffAccessSaving.save(
          { staffAccessReader, staffRepository },
          {
            userId,
            access,
            actor:
              actorId === undefined ? AccessActor.Seed() : AccessActor.Account({ userId: actorId }),
          },
        ),
      )
    }),
  )
