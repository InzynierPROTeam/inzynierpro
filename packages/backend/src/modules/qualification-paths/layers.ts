import { Layer } from 'effect'

import { PathLockService } from './application/PathLockService.js'
import * as QualificationPathsReaderPostgres from './infrastructure/SqlQualificationPathsReader.js'
import * as QualificationPathsRepositoryPostgres from './infrastructure/SqlQualificationPathsRepository.js'

export const adapters = Layer.mergeAll(
  QualificationPathsReaderPostgres.layer,
  QualificationPathsRepositoryPostgres.layer,
)

export const services = PathLockService.layer
