import { describe, expect, it } from '@effect/vitest'
import { Cursor, PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  type AnyRichContent,
  imageAssetIds,
  paragraphs,
  RichContent,
} from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Ref, Schema } from 'effect'

import {
  toResolvedRichContentResponse,
  withContentAssetAddresses,
  withOffsetPageContentAssetAddresses,
  withPageContentAssetAddresses,
} from './ContentAssetAddressesProjection.js'
import { ContentAssetService } from './ContentAssetService.js'

const assetId = ContentAssetId.make('0190a000-0000-7000-8000-000000000001')

const contents = [paragraphs('First'), paragraphs('Second')]

const addresses = new Map([[assetId, 'https://storage.local/asset']])

const signing = Effect.gen(function* () {
  const signed = yield* Ref.make<ReadonlyArray<ReadonlyArray<AnyRichContent>>>([])

  const layer = Layer.mock(ContentAssetService)({
    sign: asked => Ref.update(signed, calls => [...calls, asked]).pipe(Effect.as(addresses)),
  })

  return { signed: Ref.get(signed), layer }
})

const contentsOf = (item: AnyRichContent) => [item]

const written = (content: AnyRichContent, signedAs: ReadonlyMap<string, string>) => ({
  content,
  images: imageAssetIds(content).length,
  address: signedAs.get(assetId),
})

const page = contents.map(content => written(content, addresses))

describe('ContentAssetAddressesProjection', () => {
  it.effect('signs the contents of a value once and writes it with the addresses', () =>
    Effect.gen(function* () {
      const { signed, layer } = yield* signing

      const projected = yield* withContentAssetAddresses(
        contentsOf,
        written,
      )(contents[0]!).pipe(Effect.provide(layer))

      expect(projected).toEqual(page[0])
      expect(yield* signed).toEqual([[contents[0]]])
    }),
  )

  it.effect('signs a cursor page at once and keeps where it continues', () =>
    Effect.gen(function* () {
      const { signed, layer } = yield* signing
      const meta = { hasMore: true, nextCursor: Cursor.make('next') }

      const projected = yield* withPageContentAssetAddresses(
        contentsOf,
        written,
      )({ data: contents, meta }).pipe(Effect.provide(layer))

      expect(projected).toEqual({ data: page, meta })
      expect(yield* signed).toEqual([contents])
    }),
  )

  it.effect('signs an offset page at once and keeps its totals', () =>
    Effect.gen(function* () {
      const { signed, layer } = yield* signing

      const meta = {
        total: 4,
        page: PageNumber.make(2),
        limit: PageLimit.make(2),
        offset: 2,
      }

      const projected = yield* withOffsetPageContentAssetAddresses(
        contentsOf,
        written,
      )({ data: contents, meta }).pipe(Effect.provide(layer))

      expect(projected).toEqual({ data: page, meta })
      expect(yield* signed).toEqual([contents])
    }),
  )

  it('names every image of a content with its address, or none when it has none', () => {
    const unsigned = ContentAssetId.make('0190a000-0000-7000-8000-000000000002')

    const image = (id: ContentAssetId) => ({
      type: 'image',
      attrs: { assetId: id, alt: 'Drawing', caption: null },
    })

    const content = Schema.decodeSync(RichContent)({
      version: 1,
      doc: { type: 'doc', content: [image(assetId), image(unsigned)] },
    })

    expect(toResolvedRichContentResponse(content, addresses)).toEqual({
      content,
      assets: [
        { id: assetId, url: addresses.get(assetId) },
        { id: unsigned, url: null },
      ],
    })
  })
})
