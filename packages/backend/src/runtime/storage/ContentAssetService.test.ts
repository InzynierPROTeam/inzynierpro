import { describe, expect, it } from '@effect/vitest'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { type AnyRichContent, paragraphs } from '@inzpro/rich-content/rich-content'
import { Duration, Effect, Layer, Ref } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ContentAssetService } from './ContentAssetService.js'
import { FileStorage } from './FileStorage.js'
import { StoredFiles } from './StoredFiles.js'

const uuid = (suffix: number) => `0190a000-0000-7000-8000-00000000000${suffix}`

const first = ContentAssetId.make(uuid(1))
const second = ContentAssetId.make(uuid(2))

const withImages = (...ids: ReadonlyArray<ContentAssetId>): AnyRichContent => {
  const text = paragraphs('Figure')

  return {
    ...text,
    doc: {
      ...text.doc,
      content: [
        ...text.doc.content,
        ...ids.map(assetId => ({
          type: 'image',
          attrs: { assetId, alt: 'Figure', caption: null },
        })),
      ],
    },
  }
}

const signing = (asked: Ref.Ref<ReadonlyArray<ReadonlyArray<ContentAssetId>>>) =>
  ContentAssetService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(StoredFiles)({
          locations: ids =>
            Ref.update(asked, calls => [...calls, ids]).pipe(
              Effect.as(ids.map(id => ({ id, storageKey: `key-${id}` }))),
            ),
        }),
        Layer.mock(FileStorage)({
          signedGetUrl: (key, lifetime) =>
            Effect.succeed(`https://storage.local/${key}?s=${Duration.toSeconds(lifetime)}`),
        }),
      ),
    ),
  )

const sign = (contents: ReadonlyArray<AnyRichContent>) =>
  ContentAssetService.use(service => service.sign(contents))

describe('ContentAssetService', () => {
  it.effect('signs each image of the contents once, for an hour of reading', () =>
    Effect.gen(function* () {
      const asked = yield* Ref.make<ReadonlyArray<ReadonlyArray<ContentAssetId>>>([])

      const addresses = yield* sign([withImages(first, second), withImages(first)]).pipe(
        Effect.provide(signing(asked)),
      )

      expect(yield* Ref.get(asked)).toEqual([[first, second]])
      expect([...addresses]).toEqual([
        [first, `https://storage.local/key-${first}?s=3600`],
        [second, `https://storage.local/key-${second}?s=3600`],
      ])
    }),
  )

  it.effect('shows contents without addresses when they cannot be looked up', () =>
    Effect.gen(function* () {
      const addresses = yield* sign([withImages(first)])

      expect([...addresses]).toEqual([])
    }).pipe(
      Effect.provide(
        ContentAssetService.layer.pipe(
          Layer.provide(
            Layer.mergeAll(
              Layer.mock(StoredFiles)({
                locations: () =>
                  Effect.fail(
                    new InfrastructureError({ service: 'StoredFiles', cause: new Error('down') }),
                  ),
              }),
              Layer.mock(FileStorage)({}),
            ),
          ),
        ),
      ),
    ),
  )
})
