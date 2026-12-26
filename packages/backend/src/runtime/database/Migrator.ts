import { Effect, Layer } from 'effect'
import { PersistedQueue } from 'effect/persistence'
import { Migrator } from 'effect/sql'
import { migrations } from '~backend/database/migrations/index.js'
import { jobQueueTable } from '~backend/runtime/jobs/JobQueue.js'

const migrateSchema = Migrator.make({})({ loader: Migrator.fromRecord(migrations) })

const migrateJobQueue = Layer.build(
  PersistedQueue.layerMigrationsSql({ tableName: jobQueueTable }),
).pipe(Effect.scoped)

export const migrate = migrateSchema.pipe(Effect.tap(() => migrateJobQueue))
