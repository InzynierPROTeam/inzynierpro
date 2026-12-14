import { Layer } from 'effect'

import { MaterialUpdateRunQueue } from './application/material-update-run.queue.js'
import * as MaterialUpdateReaderPostgres from './infrastructure/material-update.reader.postgres.js'
import * as MaterialUpdateRepositoryPostgres from './infrastructure/material-update.repository.postgres.js'

export const adapters = Layer.mergeAll(
  MaterialUpdateReaderPostgres.layer,
  MaterialUpdateRepositoryPostgres.layer,
)

export const queues = MaterialUpdateRunQueue.layer
