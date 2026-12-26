import { Layer } from 'effect'

import * as MaterialUpdatesHandlers from './http/MaterialUpdatesHandlers.js'
import * as MaterialUpdateRunQueue from './infrastructure/jobs/MaterialUpdateRunQueue.js'
import * as SqlMaterialUpdateReader from './infrastructure/persistence/SqlMaterialUpdateReader.js'
import * as SqlMaterialUpdateRepository from './infrastructure/persistence/SqlMaterialUpdateRepository.js'
import * as MaterialUpdateRunHandler from './jobs/MaterialUpdateRunHandler.js'

export const adapters = Layer.mergeAll(
  SqlMaterialUpdateReader.layer,
  SqlMaterialUpdateRepository.layer,
)

export const queues = MaterialUpdateRunQueue.layer

export const handlers = MaterialUpdatesHandlers.layer

export const scheduleMaterialUpdateRuns = MaterialUpdateRunQueue.scheduleRuns

export const consumeMaterialUpdateRuns = MaterialUpdateRunQueue.MaterialUpdateRunQueue.use(queue =>
  queue.process(MaterialUpdateRunHandler.handle),
)
