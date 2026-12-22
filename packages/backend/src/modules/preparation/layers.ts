import { Layer } from 'effect'

import { AssignmentService } from './application/assignment.service.js'
import * as PreparationReaderPostgres from './infrastructure/preparation.reader.postgres.js'
import * as PreparationRepositoryPostgres from './infrastructure/preparation.repository.postgres.js'

export const adapters = Layer.mergeAll(
  PreparationReaderPostgres.layer,
  PreparationRepositoryPostgres.layer,
)

export const services = AssignmentService.layer
