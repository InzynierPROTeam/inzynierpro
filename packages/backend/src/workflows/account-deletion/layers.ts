import * as AccountDeletionHandlers from './http/AccountDeletionHandlers.js'
import * as AccountCleanupQueue from './infrastructure/jobs/AccountCleanupQueue.js'
import * as AccountCleanupRecoveryQueue from './infrastructure/jobs/AccountCleanupRecoveryQueue.js'
import * as AccountCleanupHandler from './jobs/AccountCleanupHandler.js'
import * as AccountCleanupRecoveryHandler from './jobs/AccountCleanupRecoveryHandler.js'

export const queues = AccountCleanupQueue.layer

export const handlers = AccountDeletionHandlers.layer

export const consumeAccountCleanups = AccountCleanupQueue.AccountCleanupQueue.use(queue =>
  queue.process(AccountCleanupHandler.handle),
)

export const recoveryQueues = AccountCleanupRecoveryQueue.layer

export const scheduleAccountCleanupRecoveries = AccountCleanupRecoveryQueue.scheduleRecoveries

export const consumeAccountCleanupRecoveries =
  AccountCleanupRecoveryQueue.AccountCleanupRecoveryQueue.use(queue =>
    queue.process(AccountCleanupRecoveryHandler.handle),
  )
