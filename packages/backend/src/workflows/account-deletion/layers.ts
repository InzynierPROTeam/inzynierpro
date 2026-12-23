import * as AccountDeletionHandlers from './http/AccountDeletionHandlers.js'
import * as AccountCleanupQueue from './infrastructure/jobs/AccountCleanupQueue.js'
import * as AccountCleanupHandler from './jobs/AccountCleanupHandler.js'

export const queues = AccountCleanupQueue.layer

export const handlers = AccountDeletionHandlers.layer

export const consumeAccountCleanups = AccountCleanupQueue.AccountCleanupQueue.use(queue =>
  queue.process(AccountCleanupHandler.handle),
)
