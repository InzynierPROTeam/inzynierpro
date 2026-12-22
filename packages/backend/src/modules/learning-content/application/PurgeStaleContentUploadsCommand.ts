import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import {
  contentAssetKey,
  stagedUploadKey,
  unconfirmedUploadCutoff,
} from '../domain/content-upload.rules.js'
import { ContentUploadReader } from './content-upload.reader.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { FileStorage } from './file-storage.service.js'

const uploadBatchSize = 100

const purgeUpload = Effect.fn('LearningContent.purgeContentUpload')(function* (
  id: ContentAssetId,
  cutoff: DateTime.Utc,
) {
  const fileStorage = yield* FileStorage
  const contentUploadRepository = yield* ContentUploadRepository

  const contentUploadReader = yield* ContentUploadReader
  const transaction = yield* Transaction

  yield* transaction.run(
    Effect.gen(function* () {
      yield* contentUploadRepository.lock(id)

      const upload = yield* contentUploadReader.findStale(id, cutoff)

      if (Option.isNone(upload)) {
        return
      }

      yield* fileStorage.remove(stagedUploadKey(id))

      if (!upload.value.isRecorded) {
        yield* fileStorage.remove(contentAssetKey(id))
      }

      yield* contentUploadRepository.remove(id)
    }),
  )
})

export const purgeStaleContentUploads = Effect.fn('LearningContent.purgeStaleContentUploads')(
  function* () {
    const contentUploadReader = yield* ContentUploadReader
    const cutoff = unconfirmedUploadCutoff(yield* DateTime.now)

    let purged = 0

    do {
      const uploads = yield* contentUploadReader.createdBefore(cutoff, uploadBatchSize)

      yield* Effect.forEach(uploads, ({ id }) => purgeUpload(id, cutoff), { discard: true })

      purged = uploads.length
    } while (purged === uploadBatchSize)
  },
)
