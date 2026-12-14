import { DateTime, Effect } from 'effect'

import type { StaleContentUpload } from '../domain/content-upload.model.js'
import {
  contentAssetKey,
  stagedUploadKey,
  unconfirmedUploadCutoff,
} from '../domain/content-upload.rules.js'
import { ContentUploadReader } from './content-upload.reader.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { FileStorage } from './file-storage.port.js'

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

export const purgeStaleContentUploads = Effect.fn('LearningContent.purgeStaleContentUploads')(
  function* () {
    const contentUploadReader = yield* ContentUploadReader
    const cutoff = unconfirmedUploadCutoff(yield* DateTime.now)

    let purged = 0

    do {
      const uploads = yield* contentUploadReader.createdBefore(cutoff, uploadBatchSize)

      yield* Effect.forEach(uploads, purgeUpload, { discard: true })

      purged = uploads.length
    } while (purged === uploadBatchSize)
  },
)
