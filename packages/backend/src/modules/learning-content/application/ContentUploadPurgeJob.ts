import { DateTime, Duration, Effect, Schedule } from 'effect'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

import { ContentUploadPurgeQueue } from './ContentUploadPurgeQueue.js'
import { purgeStaleContentUploads } from './PurgeStaleContentUploadsCommand.js'

const offerHourlyPurge = Effect.gen(function* () {
  const contentUploadPurgeQueue = yield* ContentUploadPurgeQueue
  const now = DateTime.toEpochMillis(yield* DateTime.now)
  const hour = Math.floor(now / Duration.toMillis(Duration.hours(1)))

  yield* contentUploadPurgeQueue.offer({}, { id: `content-upload-purge-${hour}` })
})

export const scheduleContentUploadPurges = offerHourlyPurge.pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not schedule the content upload purge', redactCause(cause)),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)

export const processContentUploadPurges = Effect.gen(function* () {
  const contentUploadPurgeQueue = yield* ContentUploadPurgeQueue

  return yield* contentUploadPurgeQueue.process(() => purgeStaleContentUploads())
})
