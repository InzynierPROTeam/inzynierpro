import { Context, DateTime, Duration, Effect, Layer, Schedule, Schema } from 'effect'
import { makeJobQueue } from '~api/lib/job-queue.js'

import type { StaleContentUpload } from '../domain/content-upload.model.js'
import {
  contentAssetKey,
  stagedUploadKey,
  unconfirmedUploadCutoff,
} from '../domain/content-upload.rules.js'
import { ContentUploadReader } from './content-upload.reader.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { FileStorage } from './file-storage.service.js'

const makeContentUploadPurgeQueue = makeJobQueue({
  name: 'content-upload-purges',
  schema: Schema.Struct({}),
  maxAttempts: 10,
})

export class ContentUploadPurgeQueue extends Context.Service<
  ContentUploadPurgeQueue,
  Effect.Success<typeof makeContentUploadPurgeQueue>
>()('api/modules/learning-content/ContentUploadPurgeQueue') {}

export const ContentUploadPurgeQueueLive = Layer.effect(
  ContentUploadPurgeQueue,
  makeContentUploadPurgeQueue,
)

const uploadBatchSize = 100

const purgeUpload = Effect.fn('LearningContent.purgeContentUpload')(function* ({
  id,
  isRecorded,
}: StaleContentUpload) {
  const fileStorage = yield* FileStorage
  const contentUploadRepository = yield* ContentUploadRepository

  yield* fileStorage.remove(stagedUploadKey(id))

  if (!isRecorded) {
    yield* fileStorage.remove(contentAssetKey(id))
  }

  yield* contentUploadRepository.remove(id)
})

export const purgeStaleContentUploads = Effect.gen(function* () {
  const contentUploadReader = yield* ContentUploadReader
  const cutoff = unconfirmedUploadCutoff(yield* DateTime.now)

  let purged = 0

  do {
    const uploads = yield* contentUploadReader.createdBefore(cutoff, uploadBatchSize)

    yield* Effect.forEach(uploads, purgeUpload, { discard: true })

    purged = uploads.length
  } while (purged === uploadBatchSize)
})

const offerHourlyPurge = Effect.gen(function* () {
  const contentUploadPurgeQueue = yield* ContentUploadPurgeQueue
  const now = DateTime.toEpochMillis(yield* DateTime.now)
  const hour = Math.floor(now / Duration.toMillis(Duration.hours(1)))

  yield* contentUploadPurgeQueue.offer({}, { id: `content-upload-purge-${hour}` })
})

export const scheduleContentUploadPurges = offerHourlyPurge.pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not schedule the content upload purge', cause),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)

export const processContentUploadPurges = Effect.gen(function* () {
  const contentUploadPurgeQueue = yield* ContentUploadPurgeQueue

  return yield* contentUploadPurgeQueue.process(() => purgeStaleContentUploads)
})
