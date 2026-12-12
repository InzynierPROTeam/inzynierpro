import { UploadedImage } from '@inzpro/api-contracts/modules/learning-content/responses'
import { databaseLayerFromConfig } from '@inzpro/db'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect, Layer, Option, Schema } from 'effect'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { ContentUploadReaderLive } from '~api/modules/learning-content/infrastructure/content-upload.reader.postgres.js'
import { ContentUploadRepositoryLive } from '~api/modules/learning-content/infrastructure/content-upload.repository.postgres.js'
import { fileStorageS3LayerFromConfig } from '~api/modules/learning-content/infrastructure/file-storage.service.s3.js'
import { startTestApi, type TestApi, type TestVisitor } from '~api/test/api-server.js'
import { fixedWallClockLayer } from '~api/test/clock.js'
import { contentAssetsClient, signedInAccount } from '~api/test/content-assets.js'
import { runWithFileStorage } from '~api/test/file-storage.js'
import { pngBytes } from '~api/test/image-fixtures.js'

import { stagedUploadKey } from '../domain/content-upload.rules.js'
import { purgeStaleContentUploads } from './content-upload-purge.job.js'
import { FileStorage } from './file-storage.service.js'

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
    purgeStaleContentUploads.pipe(
      Effect.provide(
        Layer.mergeAll(
          ContentUploadReaderLive,
          ContentUploadRepositoryLive,
          fileStorageS3LayerFromConfig,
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
