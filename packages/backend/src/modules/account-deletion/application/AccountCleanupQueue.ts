import { Context, Effect, Layer } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

import { AccountCleanupJob } from '../domain/AccountCleanupModel.js'

const makeAccountCleanupQueue = makeJobQueue({
  name: 'account-cleanups',
  schema: AccountCleanupJob,
  maxAttempts: 10,
})

export class AccountCleanupQueue extends Context.Service<
  AccountCleanupQueue,
  Effect.Success<typeof makeAccountCleanupQueue>
>()('api/modules/account-deletion/AccountCleanupQueue') {
  static readonly layer = Layer.effect(AccountCleanupQueue, makeAccountCleanupQueue)
}
