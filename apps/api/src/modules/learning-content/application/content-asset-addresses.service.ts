import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { imageAssetIds, type AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Duration, Effect } from 'effect'
import { type CursorPage, mapCursorPage } from '~api/lib/cursor-pagination.js'
import { type OffsetPage, mapOffsetPage } from '~api/lib/offset-pagination.js'

import { ContentAssetReader } from './content-asset.reader.js'
import { FileStorage } from './file-storage.service.js'

export type ContentAssetAddresses = ReadonlyMap<ContentAssetId, string>

export const contentAssetAddressLifetime = Duration.hours(1)

const signContentAssetAddresses = Effect.fn('LearningContent.signContentAssetAddresses')(
  function* (contents: ReadonlyArray<AnyRichContent>) {
    const contentAssetReader = yield* ContentAssetReader
    const fileStorage = yield* FileStorage

    const locations = yield* contentAssetReader.locations(
      Arr.dedupe(contents.flatMap(imageAssetIds)),
    )

    const addresses = yield* Effect.forEach(locations, location =>
      Effect.map(
        fileStorage.signedGetUrl(location.storageKey, contentAssetAddressLifetime),
        url => [location.id, url] as const,
      ),
    )

    return new Map<ContentAssetId, string>(addresses)
  },
  Effect.catch(error =>
    Effect.logWarning('Content asset addresses are unavailable', error.cause).pipe(
      Effect.as(new Map<ContentAssetId, string>()),
    ),
  ),
)

export const withContentAssetAddresses =
  <A, B>(
    contentsOf: (value: A) => ReadonlyArray<AnyRichContent>,
    toDto: (value: A, addresses: ContentAssetAddresses) => B,
  ) =>
  (value: A) =>
    Effect.map(signContentAssetAddresses(contentsOf(value)), addresses => toDto(value, addresses))

export const withPageContentAssetAddresses = <A, B>(
  contentsOf: (item: A) => ReadonlyArray<AnyRichContent>,
  toDto: (item: A, addresses: ContentAssetAddresses) => B,
) =>
  withContentAssetAddresses(
    (page: CursorPage<A>) => page.data.flatMap(contentsOf),
    (page, addresses) => mapCursorPage(page, item => toDto(item, addresses)),
  )

export const withOffsetPageContentAssetAddresses = <A, B>(
  contentsOf: (item: A) => ReadonlyArray<AnyRichContent>,
  toDto: (item: A, addresses: ContentAssetAddresses) => B,
) =>
  withContentAssetAddresses(
    (page: OffsetPage<A>) => page.data.flatMap(contentsOf),
    (page, addresses) => mapOffsetPage(page, item => toDto(item, addresses)),
  )
