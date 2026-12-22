import { Layer } from 'effect'

import { EditionReviewService } from './application/EditionReviewService.js'
import { WorkItemIntakeService } from './application/IntakeService.js'
import { PurgeQueue } from './application/RedactionQueue.js'
import { ReferenceCheckService } from './application/ReferenceCheckService.js'
import { WorkDraftService } from './application/WorkDraftService.js'
import * as IntakeRepositoryPostgres from './infrastructure/SqlIntakeRepository.js'
import * as ReferenceCheckReaderPostgres from './infrastructure/SqlReferenceCheckReader.js'
import * as ReferenceCheckRepositoryPostgres from './infrastructure/SqlReferenceCheckRepository.js'
import * as WorkDraftRepositoryPostgres from './infrastructure/SqlWorkDraftRepository.js'
import * as WorkReaderPostgres from './infrastructure/SqlWorkReader.js'
import * as WorkRepositoryPostgres from './infrastructure/SqlWorkRepository.js'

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
