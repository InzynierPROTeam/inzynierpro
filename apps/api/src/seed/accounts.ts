import { Effect, Layer } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { StaffAccessService } from '~api/modules/staff/application/save-staff-access.service.js'
import * as StaffReaderPostgres from '~api/modules/staff/infrastructure/staff.reader.postgres.js'
import * as StaffRepositoryPostgres from '~api/modules/staff/infrastructure/staff.repository.postgres.js'

import { seedAdmin } from './admin.js'
import type { SeedArguments } from './arguments.js'
import { seedDemoLearner } from './demo-learner.js'
import { seedRankedLearners } from './ranked-learners.js'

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
