import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

import { EliBuildBacklogReader } from '../../application/ports/EliBuildBacklogReader.js'
import { EliBuildScheduler } from '../../application/ports/EliBuildScheduler.js'
import {
  EliBuildPayload,
  eliBuildMaxAttempts,
  eliBuildQueueName,
} from '../../domain/EliBuildModel.js'

const makeEliBuildQueue = makeJobQueue({
  name: eliBuildQueueName,
  schema: EliBuildPayload,
  maxAttempts: eliBuildMaxAttempts,
})

export class EliBuildQueue extends Context.Service<
  EliBuildQueue,
  Effect.Success<typeof makeEliBuildQueue>
>()('backend/sources/EliBuildQueue') {}

export const layer = Layer.effectContext(
  Effect.gen(function* () {
    const queue = yield* makeEliBuildQueue
    const jobBacklogReader = yield* JobBacklogReader
    const wrap = InfrastructureError.wrap('EliBuildQueue')

    const scheduler = EliBuildScheduler.of({
      offer: Effect.fn('Sources.EliBuildQueue.offer')(function* (id) {
        yield* queue.offer({ id }, { id })
      }, wrap),
    })

    const backlogReader = EliBuildBacklogReader.of({
      isQueued: Effect.fn('Sources.EliBuildQueue.isQueued')(function* (id) {
        return yield* jobBacklogReader.isPending({ queue: eliBuildQueueName, id })
      }, wrap),
    })

    return Context.make(EliBuildQueue, queue).pipe(
      Context.add(EliBuildScheduler, scheduler),
      Context.add(EliBuildBacklogReader, backlogReader),
    )
  }),
)
