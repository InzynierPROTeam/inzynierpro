import { AccountCleanupQueue } from './application/AccountCleanupQueue.js'
import * as AccountSessionsAuth from './infrastructure/AuthAccountSessionsService.js'
import * as AccountDeletionRepositoryPostgres from './infrastructure/SqlAccountDeletionRepository.js'

export const adapters = AccountDeletionRepositoryPostgres.layer
export const auth = AccountSessionsAuth.layer
export const queues = AccountCleanupQueue.layer
