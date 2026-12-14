import { Layer } from 'effect'

import { WorkItemIntakeService } from './application/intake.service.js'
import { PurgeQueue } from './application/redaction.queue.js'
import * as IntakeRepositoryPostgres from './infrastructure/intake.repository.postgres.js'
import * as WorkReaderPostgres from './infrastructure/work.reader.postgres.js'
import * as WorkRepositoryPostgres from './infrastructure/work.repository.postgres.js'

export const adapters = Layer.mergeAll(
  IntakeRepositoryPostgres.layer,
  WorkReaderPostgres.layer,
  WorkRepositoryPostgres.layer,
)

export const services = WorkItemIntakeService.layer
export const queues = PurgeQueue.layer
