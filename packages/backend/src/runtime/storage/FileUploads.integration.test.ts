import { expect } from '@effect/vitest'
import {
  sourceImportUpload,
  pdfMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect, Layer, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { integration } from '~backend/testing/SharedApi.js'

import { FileStorage } from './FileStorage.js'
import { FileUploads } from './FileUploads.js'
import * as SqlStoredFiles from './SqlStoredFiles.js'
import type { PendingFile } from './StoredFileModel.js'
import { StoredFiles } from './StoredFiles.js'

const firstBatch = 100
const stuck = Array.from({ length: firstBatch }, (_, index) => `purge-probe/stuck/${index}`)

const storageRefusing = (refused: ReadonlySet<string>) =>
  Layer.effect(
    FileStorage,
    Effect.map(FileStorage, fileStorage =>
      FileStorage.of({
        ...fileStorage,
        remove: key =>
          refused.has(key)
            ? Effect.fail(new InfrastructureError({ service: 'FileStorage', cause: 'refused' }))
            : Effect.void,
      }),
    ),
  )

integration('the purge of stale uploads', it => {
  it.effect('keeps recent uploads and files it cannot remove, passes the latter and fails', () =>
    Effect.gen(function* () {
      const businessClock = yield* BusinessClock
      const uploadedAt = DateTime.makeUnsafe('2000-01-01T00:00:00.000Z')
      const removable = 'purge-probe/removable'
      const recent = 'purge-probe/recent'

      const pending = (storageKey: string, createdAt: DateTime.Utc): PendingFile => ({
        storageKey,
        purpose: sourceImportUpload,
        ownerId: Option.none(),
        mediaType: pdfMediaType,
        createdAt,
      })

      yield* businessClock.set(DateTime.add(uploadedAt, { days: 2 }))

      const storedFiles = yield* StoredFiles
      const fileUploads = yield* FileUploads

      yield* Effect.forEach(stuck, key => storedFiles.addPending(pending(key, uploadedAt)), {
        discard: true,
      })

      yield* storedFiles.addPending(pending(removable, DateTime.add(uploadedAt, { seconds: 1 })))
      yield* storedFiles.addPending(
        pending(recent, DateTime.add(uploadedAt, { hours: 24, minutes: 1 })),
      )
      const failure = yield* Effect.flip(fileUploads.purgeStale)

      expect(failure).toBeInstanceOf(InfrastructureError)
      expect(yield* storedFiles.findPending(removable)).toStrictEqual(Option.none())
      expect(Option.isSome(yield* storedFiles.findPending(recent))).toBe(true)

      yield* storedFiles.removePending(recent)
      expect(Option.isSome(yield* storedFiles.findPending('purge-probe/stuck/0'))).toBe(true)
    }).pipe(
      Effect.provide(
        FileUploads.layer.pipe(
          Layer.provideMerge(SqlStoredFiles.layer),
          Layer.provide(storageRefusing(new Set(stuck))),
          Layer.provide(SecureRandom.layerWebCrypto),
        ),
      ),
    ),
  )

  it.effect('gives every new file an id of its own', () =>
    Effect.gen(function* () {
      const { nextAssetId } = yield* FileUploads

      expect(yield* nextAssetId).not.toBe(yield* nextAssetId)
    }).pipe(
      Effect.provide(
        FileUploads.layer.pipe(
          Layer.provide(SqlStoredFiles.layer),
          Layer.provide(storageRefusing(new Set())),
          Layer.provide(SecureRandom.layerWebCrypto),
        ),
      ),
    ),
  )
})
