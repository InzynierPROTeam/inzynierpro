import { UploadedImage } from '@inzpro/api-contracts/modules/learning-content/responses'
import { databaseLayerFromConfig } from '@inzpro/db'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { ContentAssetId, pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { PDFDocument } from 'pdf-lib'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { Transaction } from '~api/lib/transaction.js'
import * as ContentUploadReaderPostgres from '~api/modules/learning-content/infrastructure/content-upload.reader.postgres.js'
import * as ContentUploadRepositoryPostgres from '~api/modules/learning-content/infrastructure/content-upload.repository.postgres.js'
import * as LearningContent from '~api/modules/learning-content/layers.js'
import { startTestApi, type TestApi, type TestVisitor } from '~api/test/api-server.js'
import { fixedWallClockLayer } from '~api/test/clock.js'
import { contentAssetsClient, signedInAccount } from '~api/test/content-assets.js'
import { runWithFileStorage } from '~api/test/file-storage.js'
import { pngBytes } from '~api/test/image-fixtures.js'
import { runFixture } from '~api/test/run-fixture.js'

import { contentAssetKey, stagedUploadKey } from '../domain/content-upload.rules.js'
import { ContentUploadRepository } from './content-upload.repository.js'
import { FileStorage } from './file-storage.service.js'
import { purgeStaleContentUploads } from './purge-stale-content-uploads.command.js'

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

const purgeAt = (now: string) =>
  Effect.runPromise(
    purgeStaleContentUploads().pipe(
      Effect.provide(
        Layer.mergeAll(
          Transaction.layer,
          ContentUploadReaderPostgres.layer,
          ContentUploadRepositoryPostgres.layer,
          LearningContent.storage,
          fixedWallClockLayer(DateTime.makeUnsafe(now)),
        ).pipe(Layer.provide(databaseLayerFromConfig)),
      ),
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

test('purges a tracked PDF when its worker stopped before recording the edition', async () => {
  const id = ContentAssetId.make(SecureRandom.uuidV7Unsafe())
  const key = contentAssetKey(id)
  const pdf = await PDFDocument.create()
  pdf.addPage()
  const body = await pdf.save()

  await runFixture(
    Effect.gen(function* () {
      const contentUploadRepository = yield* ContentUploadRepository
      const fileStorage = yield* FileStorage

      yield* contentUploadRepository.trackStorageWrite({
        id,
        mediaType: pdfMediaType,
        createdAt: uploadedAt,
      })
      yield* fileStorage.put({ key, mediaType: pdfMediaType, body })
    }),
  )

  await purgeAt('2001-03-11T12:00:00.000Z')

  expect(await runWithFileStorage(FileStorage.use(storage => storage.storedSize(key)))).toEqual(
    Option.none(),
  )
})
