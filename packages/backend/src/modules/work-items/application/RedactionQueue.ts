import { Uuid } from '@inzpro/domain/common/id'
import { Context, Effect, Layer, Schema } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

const queue = makeJobQueue({
  name: 'work-redactions',
  schema: Schema.Struct({ id: Uuid }),
  maxAttempts: 10,
})

export class PurgeQueue extends Context.Service<PurgeQueue, Effect.Success<typeof queue>>()(
  'api/modules/work-items/PurgeQueue',
) {
  static readonly layer = Layer.effect(PurgeQueue, queue)
}
