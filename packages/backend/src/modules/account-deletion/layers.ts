import { AccountCleanupQueue } from './application/account-cleanup.queue.js'
import * as AccountDeletionRepositoryPostgres from './infrastructure/account-deletion.repository.postgres.js'
import * as AccountSessionsAuth from './infrastructure/account-sessions.service.auth.js'

export const adapters = AccountDeletionRepositoryPostgres.layer
export const auth = AccountSessionsAuth.layer
export const queues = AccountCleanupQueue.layer
