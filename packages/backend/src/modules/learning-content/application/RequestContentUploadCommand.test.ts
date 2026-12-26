import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { ByteSize, ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { requestContentUploadOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Layer } from 'effect'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'

import * as ContentImagePolicy from '../domain/ContentImagePolicy.js'
import * as fix from '../testing/EditingStubs.js'
import * as RequestContentUploadCommand from './RequestContentUploadCommand.js'

const assetId = ContentAssetId.make('60000000-0000-7000-8000-000000000001')

const world = ({ refused = false } = {}) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(StaffAccess, {
      require: (_, permission) =>
        recorder
          .note('require access')
          .pipe(
            Effect.andThen(
              refused ? Effect.fail(new StaffPermissionMissing({ permission })) : Effect.void,
            ),
          ),
    }),
    Layer.mock(FileUploads, {
      request: recorder.answers('request', {
        assetId,
        uploadUrl: 'https://storage.example/upload',
        expiresAt: DateTime.makeUnsafe('2026-07-01T10:00:00.000Z'),
      }),
    }),
  )

  return { recorder, layer }
}

const request = RequestContentUploadCommand.execute({
  actorId: fix.actorId,
  mediaType: 'image/png',
  size: ByteSize.make(100),
})

describe('requesting an image upload', () => {
  it.effect('issues it to a permitted editor, checked again under the access lock', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      expect((yield* request).assetId).toBe(assetId)
      expect(ContentImagePolicy.imageUploadPolicy.permission).toBe(contentEditPermission)
      expect(recorder.entries).toEqual([
        'require access',
        'begin',
        'lock access',
        'require access',
        'request',
        `activity ${requestContentUploadOperation} ${assetId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('issues nothing to a member without the permission', () => {
    const { recorder, layer } = world({ refused: true })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(request))._tag).toBe('StaffPermissionMissing')
      expect(recorder.entries).toEqual(['require access'])
    }).pipe(Effect.provide(layer))
  })
})
