import { expect } from '@effect/vitest'
import {
  ContentUploadNotFound,
  ContentUploadRejected,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  contentEditPermission,
  noTeamAccess,
  sourcesManagePermission,
  teamManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import {
  ByteSize,
  type ContentAssetId,
  missingUploadRejection,
  unsupportedTypeRejection,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect, Layer, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import * as SqlStoredFiles from '~backend/runtime/storage/SqlStoredFiles.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { setStaffAccess, staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as ConfirmSourcePdfCommand from '../application/ConfirmSourcePdfCommand.js'
import * as SourcePdfFiles from './SourcePdfFiles.js'

const sourceModule = Layer.mergeAll(staffModule, FileUploads.layer).pipe(
  Layer.provideMerge(SqlStoredFiles.layer),
  Layer.provide(SecureRandom.layerWebCrypto),
)

const managing: UserAccess = {
  role: staffRole,
  permissions: [sourcesManagePermission, contentEditPermission, teamManagePermission],
}

const uploaded = Effect.fnUntraced(function* (bytes: Uint8Array<ArrayBuffer>) {
  const manager = yield* staffVisitor(managing)

  const issued = yield* manager.client.AdminSourcePdfs.RequestSourcePdf({
    payload: { size: ByteSize.make(bytes.byteLength) },
  })

  expect(yield* SourcePdfFiles.putFile(issued.uploadUrl, bytes)).toBe(200)

  const params = { assetId: issued.assetId }
  const confirm = manager.client.AdminSourcePdfs.ConfirmSourcePdf({ params })
  const input = { actorId: manager.userId, assetId: issued.assetId }

  return { manager, issued, params, confirm, input }
})

const recordedPdf = (assetId: ContentAssetId) =>
  StoredFiles.use(storedFiles => storedFiles.pdf(assetId))

const storedBytes = Effect.fnUntraced(function* (assetId: ContentAssetId) {
  const fileStorage = yield* FileStorage
  const pdf = yield* recordedPdf(assetId)

  return Option.isSome(pdf)
    ? Option.some(new Uint8Array(yield* fileStorage.read(pdf.value.storageKey)))
    : Option.none()
})

const storageThatCannotWrite = Layer.effect(
  FileStorage,
  Effect.map(FileStorage, fileStorage =>
    FileStorage.of({
      ...fileStorage,
      put: () =>
        Effect.fail(new InfrastructureError({ service: 'FileStorage', cause: 'unavailable' })),
    }),
  ),
)

integration('the upload of a source PDF', shared => {
  shared.layer(onTestDatabase(sourceModule))(it => {
    it.effect('records the pages of the uploaded file once and keeps that file', () =>
      Effect.gen(function* () {
        const businessClock = yield* BusinessClock
        const original = yield* SourcePdfFiles.pdfOf(2)
        const { manager, issued, params, confirm } = yield* uploaded(original)

        const confirmed = yield* confirm

        expect(confirmed).toEqual({ id: issued.assetId, pageCount: 2 })

        yield* SourcePdfFiles.putFile(issued.uploadUrl, yield* SourcePdfFiles.pdfOf(2))
        yield* businessClock.set(DateTime.add(yield* DateTime.now, { hours: 2 }))

        expect(yield* confirm).toEqual(confirmed)
        expect(yield* storedBytes(params.assetId)).toEqual(Option.some(original))

        const activity = yield* manager.client.Staff.ListStaffActivity({
          query: { actorId: manager.userId },
        })

        expect(activity.data).toMatchObject([
          { operation: 'confirm_source_pdf', targetId: issued.assetId },
          { operation: 'confirm_source_pdf', targetId: issued.assetId },
          { operation: 'request_source_pdf', targetId: issued.assetId },
        ])
      }),
    )

    it.effect('rejects a file that is no PDF and an upload without a file', () =>
      Effect.gen(function* () {
        const { manager, params, confirm } = yield* uploaded(new TextEncoder().encode('not a PDF'))

        const empty = yield* manager.client.AdminSourcePdfs.RequestSourcePdf({
          payload: { size: ByteSize.make(1) },
        })

        expect(yield* Effect.flip(confirm)).toEqual(
          new ContentUploadRejected({ reason: unsupportedTypeRejection }),
        )
        expect(
          yield* Effect.flip(
            manager.client.AdminSourcePdfs.ConfirmSourcePdf({
              params: { assetId: empty.assetId },
            }),
          ),
        ).toEqual(new ContentUploadRejected({ reason: missingUploadRejection }))
        expect(yield* recordedPdf(params.assetId)).toEqual(Option.none())
      }),
    )

    it.effect('does not confirm an image upload as a PDF, nor a PDF upload as an image', () =>
      Effect.gen(function* () {
        const { manager, params } = yield* uploaded(yield* SourcePdfFiles.pdfOf(1))

        const image = yield* manager.client.ContentAssets.RequestContentUpload({
          payload: { mediaType: 'image/png', size: ByteSize.make(100) },
        })

        const refusals = yield* Effect.all([
          Effect.flip(manager.client.ContentAssets.ConfirmContentUpload({ params })),
          Effect.flip(
            manager.client.AdminSourcePdfs.ConfirmSourcePdf({
              params: { assetId: image.assetId },
            }),
          ),
        ])

        expect(refusals).toEqual([new ContentUploadNotFound(), new ContentUploadNotFound()])
      }),
    )

    it.effect('records one PDF when two confirmations meet', () =>
      Effect.gen(function* () {
        const { input } = yield* uploaded(yield* SourcePdfFiles.pdfOf(1))

        const [first, second] = yield* overlap(
          ConfirmSourcePdfCommand.execute(input),
          ConfirmSourcePdfCommand.execute(input),
        )

        expect(second).toEqual(first)
        expect(yield* recordedPdf(input.assetId)).toEqual(Option.some(first))
      }),
    )

    it.effect('records nothing for access revoked while the confirmation waits', () =>
      Effect.gen(function* () {
        const { manager, params, confirm } = yield* uploaded(yield* SourcePdfFiles.pdfOf(1))

        const revoke = Effect.gen(function* () {
          const staffChanges = yield* StaffChanges

          yield* staffChanges.lockAccess
          yield* setStaffAccess(manager.userId, noTeamAccess)
        })

        const [, refusal] = yield* overlap(revoke, Effect.flip(confirm))

        expect(refusal).toEqual(new StaffPermissionRequired())
        expect(yield* recordedPdf(params.assetId)).toEqual(Option.none())
      }),
    )

    it.effect('records nothing when storage fails, and confirms on the next try', () =>
      Effect.gen(function* () {
        const bytes = yield* SourcePdfFiles.pdfOf(3)
        const { input, confirm } = yield* uploaded(bytes)

        const failure = yield* ConfirmSourcePdfCommand.execute(input).pipe(
          Effect.provide(
            FileUploads.layer.pipe(
              Layer.provide(storageThatCannotWrite),
              Layer.provide(SecureRandom.layerWebCrypto),
            ),
            { local: true },
          ),
          Effect.flip,
        )

        expect(failure).toBeInstanceOf(InfrastructureError)
        expect(yield* recordedPdf(input.assetId)).toEqual(Option.none())
        expect(yield* confirm).toEqual({ id: input.assetId, pageCount: 3 })
        expect(yield* storedBytes(input.assetId)).toEqual(Option.some(bytes))
      }),
    )
  })
})
