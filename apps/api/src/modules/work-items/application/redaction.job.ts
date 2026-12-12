import { Uuid } from '@inzpro/domain/common/id'
import { Context, DateTime, Effect, Layer, Schema } from 'effect'
import { makeJobQueue } from '~api/lib/job-queue.js'
import { RedactionRepository } from '~api/modules/submissions/application/redaction.repository.js'

const queue = makeJobQueue({
  name: 'work-redactions',
  schema: Schema.Struct({ id: Uuid }),
  maxAttempts: 10,
})

export class PurgeQueue extends Context.Service<PurgeQueue, Effect.Success<typeof queue>>()(
  'api/modules/work-items/PurgeQueue',
) {}

export const PurgeQueueLive = Layer.effect(PurgeQueue, queue)

export const purgeOriginal = Effect.fn('WorkItems.purgeOriginal')(function* (id: Uuid) {
  const redactionRepository = yield* RedactionRepository
  yield* redactionRepository.purge(id, yield* DateTime.now)
})

export const processRedactions = PurgeQueue.use(q => q.process(({ id }) => purgeOriginal(id)))
