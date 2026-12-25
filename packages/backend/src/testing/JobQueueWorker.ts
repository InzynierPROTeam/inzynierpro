import { Effect, Layer, Schema } from 'effect'
import { jobQueueStoreLayer, makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'

const [name = ''] = process.argv.slice(2)

await Effect.gen(function* () {
  const queue = yield* makeJobQueue({ name, schema: Schema.Struct({}), maxAttempts: 3 })

  return yield* queue.process(() =>
    Effect.sync(() => process.stdout.write('JOB_STARTED\n')).pipe(Effect.andThen(Effect.never)),
  )
}).pipe(
  Effect.scoped,
  Effect.provide(jobQueueStoreLayer().pipe(Layer.provideMerge(testDatabaseLayer))),
  Effect.runPromise,
)
