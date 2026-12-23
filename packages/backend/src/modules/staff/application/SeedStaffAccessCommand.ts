import type { UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { AccessActor } from '../domain/AccessChange.js'
import { StaffAccessReader } from './ports/StaffAccessReader.js'
import { StaffRepository } from './ports/StaffRepository.js'
import * as StaffAccessSaving from './StaffAccessSaving.js'

type Input = {
  readonly userId: UserId
  readonly access: UserAccess
}

export const execute = Effect.fn('SeedStaffAccessCommand.execute')(function* ({
  userId,
  access,
}: Input) {
  const staffAccessReader = yield* StaffAccessReader
  const staffRepository = yield* StaffRepository
  const transaction = yield* Transaction

  yield* transaction.run(
    Effect.gen(function* () {
      yield* staffRepository.lockAccess
      yield* StaffAccessSaving.save(
        { staffAccessReader, staffRepository },
        { userId, access, actor: AccessActor.Seed() },
      )
    }),
  )
})
