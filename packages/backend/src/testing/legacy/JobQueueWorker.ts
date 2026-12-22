import { Effect } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'
import { Greeting, makeTestStoreLayer } from '~backend/testing/legacy/JobQueue.js'

const [name = ''] = process.argv.slice(2)

await Effect.gen(function* () {
  const queue = yield* makeJobQueue({
    name,
    schema: Greeting,
    maxAttempts: 3,
  })

  return yield* queue.process(() =>
    Effect.sync(() => process.stdout.write('JOB_STARTED\n')).pipe(Effect.andThen(Effect.never)),
  )
}).pipe(Effect.scoped, Effect.provide(makeTestStoreLayer()), Effect.runPromise)
