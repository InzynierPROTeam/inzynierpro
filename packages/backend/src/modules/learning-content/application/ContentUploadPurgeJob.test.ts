import { UploadedImage } from '@inzpro/api-contracts/modules/learning-content/responses'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import {
  ContentAssetId,
  pdfMediaType,
  sourceImportUpload,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { PDFDocument } from 'pdf-lib'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { stagedUploadKey } from '~backend/runtime/storage/UploadRules.js'
import { fixedWallClockLayer } from '~backend/testing/Clock.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { pngBytes } from '~backend/testing/ImageFixtures.js'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { contentAssetsClient, signedInAccount } from '~backend/testing/legacy/ContentAssets.js'
import { runWithFileStorage } from '~backend/testing/legacy/FileStorage.js'

const uploadedAt = DateTime.makeUnsafe('2001-03-10T12:00:00.000Z')

let api: TestApi
let editor: TestVisitor
let client: ReturnType<typeof contentAssetsClient>

beforeAll(async () => {
  api = await startTestApi({ now: uploadedAt })
  client = contentAssetsClient(api)
  editor = await signedInAccount(api, { role: staffRole, permissions: [contentEditPermission] })
})

afterAll(() => api.close())

const upload = async () => (await client.upload(editor, 'image/png', pngBytes(10, 20))).assetId

const confirm = (assetId: ContentAssetId) => client.confirm(editor, assetId)

const uploadsAt = (now: DateTime.Utc) =>
  FileUploads.layer.pipe(
    Layer.provide([StoredFiles.layer, S3FileStorage.layer, SecureRandom.layerWebCrypto]),
    Layer.provideMerge(fixedWallClockLayer(now)),
    Layer.provide(testDatabaseLayer),
  )

const purgeAt = (now: string) =>
  Effect.runPromise(
    FileUploads.use(fileUploads => fileUploads.purgeStale).pipe(
      Effect.provide(uploadsAt(DateTime.makeUnsafe(now))),
      Effect.scoped,
    ),
  )

const stagedFile = (assetId: ContentAssetId) =>
  runWithFileStorage(
    Effect.flatMap(FileStorage, fileStorage => fileStorage.storedSize(stagedUploadKey(assetId))),
  )

test('an unconfirmed upload is kept for 24 hours and then removed', async () => {
  const assetId = await upload()

  await purgeAt('2001-03-11T11:59:59.000Z')

  expect(Option.isSome(await stagedFile(assetId))).toBe(true)

  await purgeAt('2001-03-11T12:00:00.000Z')

  expect(Option.isNone(await stagedFile(assetId))).toBe(true)
  expect((await confirm(assetId)).status).toBe(404)
})

test('a confirmed image survives the purge and its staged copy is removed', async () => {
  const assetId = await upload()
  const asset = Schema.decodeUnknownSync(UploadedImage)(await (await confirm(assetId)).json())

  await purgeAt('2001-03-12T12:00:00.000Z')

  expect(Option.isNone(await stagedFile(assetId))).toBe(true)
  expect((await fetch(asset.url)).status).toBe(200)
})

test('purging again changes nothing', async () => {
  const assetId = await upload()
  const kept = await upload()
  await confirm(kept)

  await purgeAt('2001-03-12T12:00:00.000Z')
  await purgeAt('2001-03-12T12:00:00.000Z')

  expect(Option.isNone(await stagedFile(assetId))).toBe(true)
  expect((await confirm(kept)).status).toBe(200)
})

test('purges a written file that was never recorded', async () => {
  const pdf = await PDFDocument.create()
  pdf.addPage()

  const body = await pdf.save()

  const key = await Effect.runPromise(
    FileUploads.use(fileUploads =>
      fileUploads.write({
        assetId: ContentAssetId.make(SecureRandom.uuidV7Unsafe()),
        purpose: sourceImportUpload,
        ownerId: Option.none(),
        mediaType: pdfMediaType,
        body,
      }),
    ).pipe(Effect.provide(uploadsAt(uploadedAt)), Effect.scoped),
  )

  await purgeAt('2001-03-11T12:00:00.000Z')

  expect(await runWithFileStorage(FileStorage.use(storage => storage.storedSize(key)))).toEqual(
    Option.none(),
  )
})
