import { DateTime, Duration, Effect, Schedule } from 'effect'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

import { FileUploads } from './FileUploads.js'
import { UploadPurgeQueue } from './UploadPurgeQueue.js'

const offerHourlyPurge = Effect.gen(function* () {
  const uploadPurgeQueue = yield* UploadPurgeQueue
  const now = DateTime.toEpochMillis(yield* DateTime.now)
  const hour = Math.floor(now / Duration.toMillis(Duration.hours(1)))

  yield* uploadPurgeQueue.offer({}, { id: `content-upload-purge-${hour}` })
})

export const scheduleUploadPurges = offerHourlyPurge.pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not schedule the content upload purge', redactCause(cause)),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)

export const processUploadPurges = Effect.gen(function* () {
  const uploadPurgeQueue = yield* UploadPurgeQueue
  const fileUploads = yield* FileUploads

  return yield* uploadPurgeQueue.process(() => fileUploads.purgeStale)
})
