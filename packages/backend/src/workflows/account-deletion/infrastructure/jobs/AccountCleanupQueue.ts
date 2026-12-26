import { UserId } from '@inzpro/domain/modules/identity/user'
import { formatWarsawIsoDate } from '@inzpro/utils/date'
import { Context, Effect, Layer, Schema } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

import { AccountCleanupScheduler } from '../../application/ports/AccountCleanupScheduler.js'

const makeAccountCleanupQueue = makeJobQueue({
  name: 'account-cleanups',
  schema: Schema.Struct({ userId: UserId }),
  maxAttempts: 10,
})

export class AccountCleanupQueue extends Context.Service<
  AccountCleanupQueue,
  Effect.Success<typeof makeAccountCleanupQueue>
>()('backend/account-deletion/AccountCleanupQueue') {}

export const layer = Layer.effectContext(
  Effect.gen(function* () {
    const queue = yield* makeAccountCleanupQueue

    const scheduler = AccountCleanupScheduler.of({
      schedule: Effect.fn('AccountDeletion.AccountCleanupQueue.schedule')(function* (userId) {
        yield* queue.offer({ userId }, { id: `account-cleanup-${userId}` })
      }, InfrastructureError.wrap('AccountCleanupQueue')),
      scheduleAgain: Effect.fn('AccountDeletion.AccountCleanupQueue.scheduleAgain')(function* (
        userId,
        at,
      ) {
        const day = formatWarsawIsoDate(at)

        yield* queue.offer({ userId }, { id: `account-cleanup-${userId}-${day}` })
      }, InfrastructureError.wrap('AccountCleanupQueue')),
    })

    return Context.make(AccountCleanupQueue, queue).pipe(
      Context.add(AccountCleanupScheduler, scheduler),
    )
  }),
)
