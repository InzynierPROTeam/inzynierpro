import { expect } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  ByteSize,
  ContentAssetId,
  contentImageUpload,
  ImageDimension,
  pdfMediaType,
  sourcePdfUpload,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { DateTime, Effect, Layer, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { integration } from '~backend/testing/SharedApi.js'

import * as SqlStoredFiles from './SqlStoredFiles.js'
import type { ImageAsset, PdfAsset, PendingFile } from './StoredFileModel.js'
import { StoredFiles } from './StoredFiles.js'

const storing = Layer.mergeAll(SqlStoredFiles.layer, SecureRandom.layerWebCrypto)

const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7())

const size = ByteSize.make(1024)

const storedAssets = Effect.gen(function* () {
  const storedFiles = yield* StoredFiles
  const imageId = ContentAssetId.make(yield* uuid)
  const pdfId = ContentAssetId.make(yield* uuid)

  const image: typeof ImageAsset.Type = {
    id: imageId,
    storageKey: `images/${imageId}`,
    mediaType: 'image/png',
    width: ImageDimension.make(20),
    height: ImageDimension.make(10),
    size,
  }

  const pdf: typeof PdfAsset.Type = {
    id: pdfId,
    storageKey: `documents/${pdfId}`,
    mediaType: pdfMediaType,
    size,
    pageCount: DocumentPageCount.make(3),
  }

  yield* storedFiles.add(image)
  yield* storedFiles.add(pdf)

  return { image, pdf }
})

const locationOf = ({ id, storageKey }: { id: ContentAssetId; storageKey: string }) => ({
  id,
  storageKey,
})

const uploadedAt = DateTime.makeUnsafe('2001-01-01T00:00:00.000Z')

const later = (seconds: number) => DateTime.add(uploadedAt, { seconds })

const uploader = UserId.make('0190a000-0000-7000-8000-000000000001')

const pendingFile = (storageKey: string, createdAt: DateTime.Utc): PendingFile => ({
  storageKey,
  purpose: contentImageUpload,
  ownerId: Option.some(uploader),
  mediaType: 'image/png',
  createdAt,
})

integration('StoredFiles', it => {
  it.effect('finds an image and a PDF each as what it is', () =>
    Effect.gen(function* () {
      const storedFiles = yield* StoredFiles
      const { image, pdf } = yield* storedAssets

      expect(yield* storedFiles.image(image.id)).toEqual(Option.some(image))
      expect(yield* storedFiles.pdf(pdf.id)).toEqual(Option.some(pdf))
      expect(yield* storedFiles.image(pdf.id)).toEqual(Option.none())
      expect(yield* storedFiles.pdf(image.id)).toEqual(Option.none())
    }).pipe(Effect.provide(storing)),
  )

  it.effect('locates every stored file, or only the images among them', () =>
    Effect.gen(function* () {
      const storedFiles = yield* StoredFiles
      const { image, pdf } = yield* storedAssets
      const ids = [image.id, pdf.id, ContentAssetId.make(yield* uuid)]

      const all = yield* storedFiles.locations(ids)

      expect(all.toSorted((left, right) => left.id.localeCompare(right.id))).toEqual(
        [image, pdf].map(locationOf),
      )
      expect(yield* storedFiles.imageLocations(ids)).toEqual([locationOf(image)])
      expect(yield* storedFiles.locations([])).toEqual([])
      expect(yield* storedFiles.imageLocations([])).toEqual([])
    }).pipe(Effect.provide(storing)),
  )

  it.effect('pages through the uploads awaiting confirmation, the oldest first', () =>
    Effect.gen(function* () {
      const storedFiles = yield* StoredFiles
      const prefix = `pages/${yield* uuid}`
      const second = pendingFile(`${prefix}/b`, later(1))
      const first = pendingFile(`${prefix}/a`, later(1))
      const third = pendingFile(`${prefix}/c`, later(2))
      const tooNew = pendingFile(`${prefix}/d`, later(3))

      yield* Effect.forEach([second, tooNew, third, first], storedFiles.addPending)

      const page = (after: Pick<PendingFile, 'createdAt' | 'storageKey'>) =>
        storedFiles.pendingUntil({ until: later(2), after, limit: 2 })

      const start = { createdAt: uploadedAt, storageKey: '' }

      expect(yield* page(start)).toEqual([first, second])
      expect(yield* page(second)).toEqual([third])

      yield* Effect.forEach([first, second, third, tooNew], file =>
        storedFiles.removePending(file.storageKey),
      )

      expect(yield* page(start)).toEqual([])
    }).pipe(Effect.provide(storing)),
  )

  it.effect('claims an upload once, and only while it is recent enough', () =>
    Effect.gen(function* () {
      const storedFiles = yield* StoredFiles

      const file: PendingFile = {
        ...pendingFile(`claims/${yield* uuid}`, later(1)),
        purpose: sourcePdfUpload,
        mediaType: pdfMediaType,
      }

      yield* storedFiles.addPending(file)

      const neighbour = pendingFile(`claims/${yield* uuid}`, later(1))

      yield* storedFiles.addPending(neighbour)

      const found = yield* storedFiles.findPending(file.storageKey)
      const tooLate = yield* storedFiles.claimPending(file.storageKey, later(1))
      const claimed = yield* storedFiles.claimPending(file.storageKey, uploadedAt)
      const again = yield* storedFiles.claimPending(file.storageKey, uploadedAt)

      expect(found).toEqual(Option.some(file))
      expect([tooLate, claimed, again]).toEqual([false, true, false])
      expect(yield* storedFiles.findPending(neighbour.storageKey)).toEqual(Option.some(neighbour))
      expect(yield* storedFiles.findPending(file.storageKey)).toEqual(Option.none())

      yield* storedFiles.removePending(neighbour.storageKey)
    }).pipe(Effect.provide(storing)),
  )
})
