import { Layer } from 'effect'

import { AccountDeletion } from './application/AccountDeletionService.js'
import { UserLockService } from './application/UserLockService.js'
import * as AccountSessionsAuth from './infrastructure/AuthAccountSessionsService.js'
import * as AccountDeletionRepositoryPostgres from './infrastructure/SqlAccountDeletionRepository.js'
import * as LoginSessionsReaderPostgres from './infrastructure/SqlLoginSessionsReader.js'
import * as UserLockRepositoryPostgres from './infrastructure/SqlUserLockRepository.js'

export const adapters = Layer.mergeAll(
  AccountDeletionRepositoryPostgres.layer,
  LoginSessionsReaderPostgres.layer,
  UserLockRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(AccountDeletion.layer, UserLockService.layer)
export const auth = AccountSessionsAuth.layer
