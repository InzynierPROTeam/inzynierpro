import { Layer } from 'effect'

import { UserLockService } from './application/user-lock.service.js'
import * as LoginSessionsReaderPostgres from './infrastructure/login-sessions.reader.postgres.js'
import * as UserLockRepositoryPostgres from './infrastructure/user-lock.repository.postgres.js'

export const adapters = Layer.mergeAll(
  LoginSessionsReaderPostgres.layer,
  UserLockRepositoryPostgres.layer,
)

export const services = UserLockService.layer
