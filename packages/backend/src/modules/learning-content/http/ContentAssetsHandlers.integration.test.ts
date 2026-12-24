import { expect } from '@effect/vitest'
import { noTeamAccess } from '@inzpro/domain/common/permission'
import { ByteSize, ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect } from 'effect'
import * as ImageFixtures from '~backend/testing/ImageFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import * as Editors from '../testing/Editors.js'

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
