import { describe, expect, it } from '@effect/vitest'
import {
  ByteSize,
  ContentAssetId,
  contentImageUpload,
  ImageDimension,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { confirmContentUploadOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Layer, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as fix from '../testing/EditingStubs.js'
import * as ConfirmContentUploadCommand from './ConfirmContentUploadCommand.js'

const assetId = ContentAssetId.make('60000000-0000-7000-8000-000000000001')

const image = {
  id: assetId,
  storageKey: 'stored/image',
  mediaType: 'image/png' as const,
  width: ImageDimension.make(10),
  height: ImageDimension.make(10),
  size: ByteSize.make(100),
}

const world = ({ recorded = Option.none<typeof image>(), pending = true } = {}) => {
  const recorder = fix.makeRecorder()
  const { storageKey: _, ...asset } = image

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(StaffAccess, { require: recorder.answers('require access', undefined) }),
    Layer.mock(StoredFiles, { image: recorder.answers('image', recorded) }),
    Layer.mock(FileUploads, {
      find: () =>
        recorder.note('find').pipe(
          Effect.andThen(DateTime.now),
          Effect.map(createdAt =>
            pending
              ? Option.some({
                  storageKey: 'pending/image',
                  purpose: contentImageUpload,
                  ownerId: Option.some(fix.actorId),
                  mediaType: image.mediaType,
                  createdAt,
                })
              : Option.none(),
          ),
        ),
      readImage: recorder.answers('readImage', { body: new Uint8Array([1]), asset }),
      write: recorder.answers('write', image.storageKey),
      record: recorder.answers('record', undefined),
    }),
    Layer.mock(FileStorage, {
      signedGetUrl: recorder.answers('sign', 'https://storage.example/image'),
    }),
  )

  return { recorder, layer }
}

const confirm = ConfirmContentUploadCommand.execute({ actorId: fix.actorId, assetId })

describe('confirming an image upload', () => {
  it.effect('writes the file outside the transaction and records it inside', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      expect(yield* confirm).toMatchObject({ id: assetId, url: 'https://storage.example/image' })
      expect(recorder.calls.get('record')).toEqual([image])
      expect(recorder.entries.indexOf('write')).toBeLessThan(recorder.entries.indexOf('begin'))
      expect(recorder.entries).toContain(`activity ${confirmContentUploadOperation} ${assetId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('answers an already recorded image without reading it again', () => {
    const { recorder, layer } = world({ recorded: Option.some(image) })

    return Effect.gen(function* () {
      expect(yield* confirm).toMatchObject({ id: assetId })
      expect(recorder.calls.has('readImage')).toBe(false)
    }).pipe(Effect.provide(layer))
  })

  it.effect('finds nothing to confirm without a pending upload', () => {
    const { recorder, layer } = world({ pending: false })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(confirm))._tag).toBe('ContentUploadNotFound')
      expect(recorder.calls.has('write')).toBe(false)
    }).pipe(Effect.provide(layer))
  })
})
