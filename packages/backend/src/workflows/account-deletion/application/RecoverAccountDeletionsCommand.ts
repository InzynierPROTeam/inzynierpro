import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Array as Arr, DateTime, Duration, Effect, Option } from 'effect'
import { AccountDeletion } from '~backend/modules/identity/public.js'

import { AccountCleanupScheduler } from './ports/AccountCleanupScheduler.js'

const firstAttemptsLast = Duration.hours(1)
const accountBatchSize = 100

export const execute = Effect.fn('AccountDeletion.RecoverAccountDeletionsCommand.execute')(
  function* () {
    const accountDeletion = yield* AccountDeletion
    const accountCleanupScheduler = yield* AccountCleanupScheduler
    const now = yield* DateTime.now
    const requestedBefore = DateTime.subtractDuration(now, firstAttemptsLast)

    let after = Option.none<UserId>()
    let accountCount = 0

    do {
      const userIds = yield* accountDeletion.findPending({
        requestedBefore,
        after,
        limit: accountBatchSize,
      })

      yield* Effect.forEach(userIds, userId => accountCleanupScheduler.scheduleAgain(userId, now))

      accountCount = userIds.length
      after = Arr.last(userIds)
    } while (accountCount === accountBatchSize)
  },
)
