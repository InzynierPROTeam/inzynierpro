import { Effect, Layer } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import * as Staff from '~backend/modules/staff/layers.js'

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
      seedAdmin(admin).pipe(Effect.provide(Staff.services.pipe(Layer.provide(Staff.adapters)))),
    )
    yield* Effect.logInfo('Made the --admin account an admin')
  }
})
