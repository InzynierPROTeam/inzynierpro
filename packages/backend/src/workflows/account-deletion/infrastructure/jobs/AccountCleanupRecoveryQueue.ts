import { formatWarsawIsoDate } from '@inzpro/utils/date'
import { Context, DateTime, Duration, Effect, Layer, Schedule, Schema } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

const makeAccountCleanupRecoveryQueue = makeJobQueue({
  name: 'account-cleanup-recoveries',
  schema: Schema.Struct({}),
  maxAttempts: 10,
})

export class AccountCleanupRecoveryQueue extends Context.Service<
  AccountCleanupRecoveryQueue,
  Effect.Success<typeof makeAccountCleanupRecoveryQueue>
>()('backend/account-deletion/AccountCleanupRecoveryQueue') {}

export const layer = Layer.effect(AccountCleanupRecoveryQueue, makeAccountCleanupRecoveryQueue)

export const offerTodaysRecovery = Effect.gen(function* () {
  const accountCleanupRecoveryQueue = yield* AccountCleanupRecoveryQueue
  const day = formatWarsawIsoDate(yield* DateTime.now)

  yield* accountCleanupRecoveryQueue.offer({}, { id: `account-cleanup-recovery-${day}` })
})

export const scheduleRecoveries = offerTodaysRecovery.pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not schedule the account cleanup recovery', redactCause(cause)),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)
