import { Layer } from 'effect'

import { MaterialUpdateRunQueue } from './application/MaterialUpdateRunQueue.js'
import * as MaterialUpdateReaderPostgres from './infrastructure/SqlMaterialUpdateReader.js'
import * as MaterialUpdateRepositoryPostgres from './infrastructure/SqlMaterialUpdateRepository.js'

export const adapters = Layer.mergeAll(
  MaterialUpdateReaderPostgres.layer,
  MaterialUpdateRepositoryPostgres.layer,
)

export const queues = MaterialUpdateRunQueue.layer
