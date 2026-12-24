import { Layer } from 'effect'

import { AssignmentService } from './application/AssignmentService.js'
import { PreparationAccessService } from './application/PreparationAccessService.js'
import * as PreparationReaderPostgres from './infrastructure/SqlPreparationReader.js'
import * as PreparationRepositoryPostgres from './infrastructure/SqlPreparationRepository.js'

export const adapters = Layer.mergeAll(
  PreparationReaderPostgres.layer,
  PreparationRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(AssignmentService.layer, PreparationAccessService.layer)
