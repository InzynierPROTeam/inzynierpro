import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { StaffReaderLive } from '~api/modules/staff/infrastructure/staff.reader.postgres.js'
import { StaffRepositoryLive } from '~api/modules/staff/infrastructure/staff.repository.postgres.js'

import { seedAdmin } from './admin.js'
import type { SeedArguments } from './arguments.js'
import { seedDemoLearner } from './demo-learner.js'
import { seedRankedLearners } from './ranked-learners.js'

export const seedAccounts = Effect.fn('Seed.seedAccounts')(function* ({
  admin,
  demo,
}: SeedArguments) {
  const sql = yield* SqlClient.SqlClient

  if (demo !== undefined) {
    yield* sql.withTransaction(seedDemoLearner(demo).pipe(Effect.andThen(seedRankedLearners())))
    yield* Effect.logInfo('Seeded demo learning data for the --demo account and ranked learners')
  }

  if (admin !== undefined) {
    yield* sql.withTransaction(
      seedAdmin(admin).pipe(Effect.provide(Layer.mergeAll(StaffReaderLive, StaffRepositoryLive))),
    )
    yield* Effect.logInfo('Made the --admin account an admin')
  }
})
