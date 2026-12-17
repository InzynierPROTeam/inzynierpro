import { Layer } from 'effect'

import { EditionReviewService } from './application/edition-review.service.js'
import { WorkItemIntakeService } from './application/intake.service.js'
import { PurgeQueue } from './application/redaction.queue.js'
import { ReferenceCheckService } from './application/reference-check.service.js'
import { WorkDraftService } from './application/work-draft.service.js'
import * as IntakeRepositoryPostgres from './infrastructure/intake.repository.postgres.js'
import * as ReferenceCheckReaderPostgres from './infrastructure/reference-check.reader.postgres.js'
import * as ReferenceCheckRepositoryPostgres from './infrastructure/reference-check.repository.postgres.js'
import * as WorkDraftRepositoryPostgres from './infrastructure/work-draft.repository.postgres.js'
import * as WorkReaderPostgres from './infrastructure/work.reader.postgres.js'
import * as WorkRepositoryPostgres from './infrastructure/work.repository.postgres.js'

export const adapters = Layer.mergeAll(
  ReferenceCheckReaderPostgres.layer,
  ReferenceCheckRepositoryPostgres.layer,
  IntakeRepositoryPostgres.layer,
  WorkReaderPostgres.layer,
  WorkRepositoryPostgres.layer,
  WorkDraftRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(
  WorkItemIntakeService.layer,
  WorkDraftService.layer,
  EditionReviewService.layer,
  ReferenceCheckService.layer,
)

export const queues = PurgeQueue.layer
