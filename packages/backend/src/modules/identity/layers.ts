import { Layer } from 'effect'

import { UserLockService } from './application/UserLockService.js'
import * as LoginSessionsReaderPostgres from './infrastructure/SqlLoginSessionsReader.js'
import * as UserLockRepositoryPostgres from './infrastructure/SqlUserLockRepository.js'

export const adapters = Layer.mergeAll(
  LoginSessionsReaderPostgres.layer,
  UserLockRepositoryPostgres.layer,
)

export const services = UserLockService.layer
