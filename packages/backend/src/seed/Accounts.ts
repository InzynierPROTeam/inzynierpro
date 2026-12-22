import { Effect, Layer } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { StaffAccessService } from '~backend/modules/staff/application/SaveStaffAccessService.js'
import * as StaffReaderPostgres from '~backend/modules/staff/infrastructure/SqlStaffReader.js'
import * as StaffRepositoryPostgres from '~backend/modules/staff/infrastructure/SqlStaffRepository.js'

import { seedAdmin } from './Admin.js'
import type { SeedArguments } from './Arguments.js'
import { seedDemoLearner } from './DemoLearner.js'
import { seedRankedLearners } from './RankedLearners.js'

export const seedAccounts = Effect.fn('Seed.seedAccounts')(function* ({
  admin,
  demo,
}: SeedArguments) {
  const transaction = yield* Transaction

  if (demo !== undefined) {
    yield* transaction.run(seedDemoLearner(demo).pipe(Effect.andThen(seedRankedLearners())))
    yield* Effect.logInfo('Seeded demo learning data for the --demo account and ranked learners')
  }

  if (admin !== undefined) {
    yield* transaction.run(
      seedAdmin(admin).pipe(
        Effect.provide(
          StaffAccessService.layer.pipe(
            Layer.provideMerge(
              Layer.merge(StaffReaderPostgres.layer, StaffRepositoryPostgres.layer),
            ),
          ),
        ),
      ),
    )
    yield* Effect.logInfo('Made the --admin account an admin')
  }
})
