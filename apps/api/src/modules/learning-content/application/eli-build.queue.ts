import { Context, Effect, Layer } from 'effect'
import { makeJobQueue } from '~api/lib/job-queue.js'

import {
  EliBuildPayload,
  eliBuildMaxAttempts,
  eliBuildQueueName,
} from '../domain/eli-build.model.js'

const queue = makeJobQueue({
  name: eliBuildQueueName,
  schema: EliBuildPayload,
  maxAttempts: eliBuildMaxAttempts,
})

export class EliBuildQueue extends Context.Service<EliBuildQueue, Effect.Success<typeof queue>>()(
  'api/modules/learning-content/EliBuildQueue',
) {
  static readonly layer = Layer.effect(EliBuildQueue, queue)
}
