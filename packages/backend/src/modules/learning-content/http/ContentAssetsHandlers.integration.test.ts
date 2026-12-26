import { expect } from '@effect/vitest'
import { noTeamAccess } from '@inzpro/domain/common/permission'
import { ByteSize, ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import * as ImageFixtures from '~backend/testing/ImageFixtures.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as Editors from '../testing/Editors.js'

type Client = Effect.Success<typeof Editors.editor>['client']

const put = (url: string, bytes: Uint8Array) =>
  Effect.promise(() =>
    fetch(url, {
      method: 'PUT',
      headers: { 'content-type': 'image/png' },
      body: new Uint8Array(bytes),
    }),
  )

const issued = (client: Client, size: number) =>
  client.ContentAssets.RequestContentUpload({
    payload: { mediaType: 'image/png', size: ByteSize.make(size) },
  })

const uploaded = Effect.fnUntraced(function* (client: Client, bytes: Uint8Array) {
  const { assetId, uploadUrl } = yield* issued(client, bytes.byteLength)

  yield* put(uploadUrl, bytes)

  return yield* client.ContentAssets.ConfirmContentUpload({ params: { assetId } })
})

integration('ContentAssetsHandlers', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('issues an upload and confirms the stored image', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor
        const bytes = ImageFixtures.pngBytes(64, 32)

        const upload = yield* client.ContentAssets.RequestContentUpload({
          payload: { mediaType: 'image/png', size: ByteSize.make(bytes.byteLength) },
        })

        const params = { assetId: upload.assetId }

        const early = yield* Effect.flip(client.ContentAssets.ConfirmContentUpload({ params }))

        const stored = yield* Effect.promise(() =>
          fetch(upload.uploadUrl, {
            method: 'PUT',
            headers: { 'content-type': 'image/png' },
            body: new Uint8Array(bytes),
          }),
        )

        expect(early._tag).toBe('ContentUploadRejected')
        expect(stored.status).toBe(200)
        expect(yield* client.ContentAssets.ConfirmContentUpload({ params })).toMatchObject({
          id: upload.assetId,
          width: 64,
          height: 32,
        })
      }),
    )

    it.effect('takes the media type and size from the stored file', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor

        expect(yield* uploaded(client, ImageFixtures.jpegBytes(320, 200))).toMatchObject({
          mediaType: 'image/jpeg',
          width: 320,
        })
        expect(yield* uploaded(client, ImageFixtures.webpBytes(48, 32))).toMatchObject({
          mediaType: 'image/webp',
          height: 32,
        })
      }),
    )

    it.effect('takes no more bytes than were declared', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor
        const bytes = ImageFixtures.pngBytes(64, 32)
        const { uploadUrl } = yield* issued(client, bytes.byteLength - 1)

        expect((yield* put(uploadUrl, bytes)).status).toBe(403)
      }),
    )

    it.effect('keeps a confirmed image when its upload address is used again', () =>
      Effect.gen(function* () {
        const { client } = yield* Editors.editor
        const bytes = ImageFixtures.pngBytes(64, 32)
        const other = ImageFixtures.pngBytes(32, 64)
        const { assetId, uploadUrl } = yield* issued(client, bytes.byteLength)
        const params = { assetId }

        yield* put(uploadUrl, bytes)

        const confirmed = yield* client.ContentAssets.ConfirmContentUpload({ params })

        yield* put(uploadUrl, other)

        const served = yield* Effect.promise(async () => {
          const response = await fetch(confirmed.url)

          return new Uint8Array(await response.arrayBuffer())
        })

        expect(served).toEqual(new Uint8Array(bytes))
        expect(yield* client.ContentAssets.ConfirmContentUpload({ params })).toMatchObject({
          width: 64,
          height: 32,
        })
      }),
    )

    it.effect('records one image for two concurrent confirmations', () =>
      Effect.gen(function* () {
        const staffChanges = yield* StaffChanges
        const { client } = yield* Editors.editor
        const bytes = ImageFixtures.pngBytes(16, 16)
        const { assetId, uploadUrl } = yield* issued(client, bytes.byteLength)

        yield* put(uploadUrl, bytes)

        const confirm = client.ContentAssets.ConfirmContentUpload({ params: { assetId } })

        const [, confirmations] = yield* overlap(
          staffChanges.lockAccess,
          Effect.all([confirm, confirm], { concurrency: 2 }),
          { waiters: 2 },
        )

        expect(confirmations.map(image => image.id)).toEqual([assetId, assetId])
      }),
    )

    it.effect('refuses an unknown upload and a visitor without team access', () =>
      Effect.gen(function* () {
        const editor = yield* Editors.editor
        const outsider = yield* staffVisitor(noTeamAccess)

        const unknown = yield* Effect.flip(
          editor.client.ContentAssets.ConfirmContentUpload({
            params: { assetId: ContentAssetId.make('60000000-0000-7000-8000-0000000000ff') },
          }),
        )

        const refused = yield* Effect.flip(
          outsider.client.ContentAssets.RequestContentUpload({
            payload: { mediaType: 'image/png', size: ByteSize.make(1) },
          }),
        )

        expect(unknown._tag).toBe('ContentUploadNotFound')
        expect(refused._tag).toBe('StaffPermissionRequired')
      }),
    )
  })
})
