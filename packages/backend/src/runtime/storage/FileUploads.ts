import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  ByteSize,
  ContentAssetId,
  type ContentAssetMediaType,
  maxImageUploadSize,
  maxPdfUploadSize,
  missingUploadRejection,
  pdfMediaType,
  tooLargeRejection,
  unsupportedTypeRejection,
  type UploadPurpose,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { Context, DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { PDFDocument } from 'pdf-lib'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { redactFailure } from '~backend/runtime/observability/RedactedFailure.js'

import { FileStorage } from './FileStorage.js'
import type {
  ContentAsset,
  ImageAsset,
  IssuedContentUpload,
  PdfAsset,
  PendingFile,
} from './StoredFileModel.js'
import { StoredFiles } from './StoredFiles.js'
import { ContentUploadRejected } from './UploadErrors.js'
import {
  readImageDetails,
  stagedUploadKey,
  storedFileKey,
  unconfirmedUploadCutoff,
  uploadUrlLifetime,
} from './UploadRules.js'

const purgeBatchSize = 100

export type UploadRequest = {
  readonly purpose: UploadPurpose
  readonly ownerId: UserId
  readonly mediaType: ContentAssetMediaType
  readonly size: ByteSize
}

export type FileWrite = {
  readonly assetId: ContentAssetId
  readonly purpose: UploadPurpose
  readonly ownerId: Option.Option<UserId>
  readonly mediaType: ContentAssetMediaType
  readonly body: Uint8Array
}

type Uploaded<A> = { readonly body: Uint8Array; readonly asset: Omit<A, 'storageKey'> }

type ReadUpload<A> = (
  assetId: ContentAssetId,
) => Effect.Effect<Uploaded<A>, ContentUploadRejected | InfrastructureError>

export class FileUploads extends Context.Service<
  FileUploads,
  {
    readonly request: (
      request: UploadRequest,
    ) => Effect.Effect<IssuedContentUpload, InfrastructureError>
    readonly find: (
      assetId: ContentAssetId,
    ) => Effect.Effect<Option.Option<PendingFile>, InfrastructureError>
    readonly readImage: ReadUpload<typeof ImageAsset.Type>
    readonly readPdf: ReadUpload<typeof PdfAsset.Type>
    readonly nextAssetId: Effect.Effect<ContentAssetId, InfrastructureError>
    readonly write: (file: FileWrite) => Effect.Effect<string, InfrastructureError>
    readonly record: (asset: ContentAsset) => Effect.Effect<void, InfrastructureError>
    readonly purgeStale: Effect.Effect<void, InfrastructureError>
  }
>()('backend/runtime/storage/FileUploads') {
  static readonly layer = Layer.effect(
    FileUploads,
    Effect.gen(function* () {
      const fileStorage = yield* FileStorage
      const storedFiles = yield* StoredFiles
      const secureRandom = yield* SecureRandom.SecureRandom
      const uuid = () => secureRandom.uuidV7().pipe(InfrastructureError.wrap('FileUploads'))

      const readStagedFile = Effect.fnUntraced(function* (
        assetId: ContentAssetId,
        limit: ByteSize,
      ) {
        const key = stagedUploadKey(assetId)
        const storedSize = yield* fileStorage.storedSize(key)

        if (Option.isNone(storedSize)) {
          return yield* new ContentUploadRejected({ reason: missingUploadRejection })
        }

        if (storedSize.value > limit) {
          return yield* new ContentUploadRejected({ reason: tooLargeRejection })
        }

        const body = yield* fileStorage.read(key)

        if (body.byteLength > limit) {
          return yield* new ContentUploadRejected({ reason: tooLargeRejection })
        }

        return body
      })

      const purge = ({ storageKey }: PendingFile) =>
        fileStorage.remove(storageKey).pipe(
          Effect.andThen(storedFiles.removePending(storageKey)),
          Effect.tapError(error =>
            Effect.logWarning(
              'Could not purge a stale upload, which stays for the next run',
              redactFailure(error),
            ).pipe(Effect.annotateLogs('app.file.storage_key', storageKey)),
          ),
        )

      return FileUploads.of({
        nextAssetId: secureRandom.uuidV7().pipe(
          InfrastructureError.wrap('FileUploads'),
          Effect.map(uuid => ContentAssetId.make(uuid)),
        ),
        request: Effect.fn('Storage.FileUploads.request')(function* ({
          purpose,
          ownerId,
          mediaType,
          size,
        }) {
          const assetId = ContentAssetId.make(yield* uuid())
          const createdAt = yield* DateTime.now
          const storageKey = stagedUploadKey(assetId)

          const uploadUrl = yield* fileStorage.signedPutUrl(
            { key: storageKey, mediaType, size },
            uploadUrlLifetime,
          )

          yield* storedFiles.addPending({
            storageKey,
            purpose,
            ownerId: Option.some(ownerId),
            mediaType,
            createdAt,
          })

          return {
            assetId,
            uploadUrl,
            expiresAt: DateTime.addDuration(createdAt, uploadUrlLifetime),
          }
        }),
        find: Effect.fn('Storage.FileUploads.find')(function* (assetId) {
          return yield* storedFiles.findPending(stagedUploadKey(assetId))
        }),
        readImage: Effect.fn('Storage.FileUploads.readImage')(function* (assetId) {
          const body = yield* readStagedFile(assetId, maxImageUploadSize)
          const details = readImageDetails(body)

          if (Option.isNone(details)) {
            return yield* new ContentUploadRejected({ reason: unsupportedTypeRejection })
          }

          return {
            body,
            asset: { id: assetId, size: ByteSize.make(body.byteLength), ...details.value },
          }
        }),
        readPdf: Effect.fn('Storage.FileUploads.readPdf')(function* (assetId) {
          const body = yield* readStagedFile(assetId, maxPdfUploadSize)

          const pageCount = yield* Effect.tryPromise({
            try: async () =>
              (await PDFDocument.load(body, { updateMetadata: false })).getPageCount(),
            catch: () => new ContentUploadRejected({ reason: unsupportedTypeRejection }),
          })

          if (!Schema.is(DocumentPageCount)(pageCount)) {
            return yield* new ContentUploadRejected({ reason: unsupportedTypeRejection })
          }

          return {
            body,
            asset: {
              id: assetId,
              mediaType: pdfMediaType,
              size: ByteSize.make(body.byteLength),
              pageCount,
            },
          }
        }),
        write: Effect.fn('Storage.FileUploads.write')(function* ({
          assetId,
          purpose,
          ownerId,
          mediaType,
          body,
        }) {
          const storageKey = storedFileKey(assetId, yield* uuid())

          yield* storedFiles.addPending({
            storageKey,
            purpose,
            ownerId,
            mediaType,
            createdAt: yield* DateTime.now,
          })
          yield* fileStorage.put({ key: storageKey, mediaType, body })

          return storageKey
        }),
        record: Effect.fn('Storage.FileUploads.record')(function* (asset) {
          const cutoff = unconfirmedUploadCutoff(yield* DateTime.now)

          if (!(yield* storedFiles.claimPending(asset.storageKey, cutoff))) {
            return yield* new InfrastructureError({
              service: 'FileUploads',
              cause: 'The written object expired before it was recorded',
            })
          }

          yield* storedFiles.add(asset)
        }),
        purgeStale: Effect.gen(function* () {
          const until = unconfirmedUploadCutoff(yield* DateTime.now)

          let after = { createdAt: DateTime.makeUnsafe(0), storageKey: '' }
          let found = 0
          let kept = 0

          do {
            const files = yield* storedFiles.pendingUntil({ until, after, limit: purgeBatchSize })
            const [, failures] = yield* Effect.partition(files, purge)

            kept += failures.length
            found = files.length
            after = files.at(-1) ?? after
          } while (found === purgeBatchSize)

          if (kept > 0) {
            return yield* new InfrastructureError({
              service: 'FileUploads',
              cause: `Could not purge ${kept} stale uploads`,
            })
          }
        }).pipe(Effect.withSpan('Storage.FileUploads.purgeStale')),
      })
    }),
  )
}
