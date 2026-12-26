import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'

import * as CleanUpAccountCommand from '../application/CleanUpAccountCommand.js'

export const handle = Effect.fn('AccountDeletion.AccountCleanupHandler.handle')(function* (job: {
  readonly userId: UserId
}) {
  const isCleanedUp = yield* CleanUpAccountCommand.execute(job.userId)

  return isCleanedUp ? undefined : jobSkipped
})
