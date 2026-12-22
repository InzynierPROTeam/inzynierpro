import { Context, Effect, Layer } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

import { MaterialUpdateRunJob } from '../domain/MaterialUpdateModel.js'

const makeMaterialUpdateRunQueue = makeJobQueue({
  name: 'material-update-runs',
  schema: MaterialUpdateRunJob,
  maxAttempts: 10,
})

export class MaterialUpdateRunQueue extends Context.Service<
  MaterialUpdateRunQueue,
  Effect.Success<typeof makeMaterialUpdateRunQueue>
>()('api/modules/material-updates/MaterialUpdateRunQueue') {
  static readonly layer = Layer.effect(MaterialUpdateRunQueue, makeMaterialUpdateRunQueue)
}
