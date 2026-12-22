import { Layer } from 'effect'

import { PathLockService } from './application/path-lock.service.js'
import * as QualificationPathsReaderPostgres from './infrastructure/qualification-paths.reader.postgres.js'
import * as QualificationPathsRepositoryPostgres from './infrastructure/qualification-paths.repository.postgres.js'

export const adapters = Layer.mergeAll(
  QualificationPathsReaderPostgres.layer,
  QualificationPathsRepositoryPostgres.layer,
)

export const services = PathLockService.layer
