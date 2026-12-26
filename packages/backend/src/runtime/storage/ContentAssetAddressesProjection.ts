import type { ResolvedRichContent } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { CursorPage, OffsetPage } from '@inzpro/domain/common/pagination'
import { type AnyRichContent, imageAssetIds } from '@inzpro/rich-content/rich-content'
import { Effect } from 'effect'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'

import { ContentAssetService, type ContentAssetAddresses } from './ContentAssetService.js'

export const withContentAssetAddresses =
  <A, B>(
    contentsOf: (value: A) => ReadonlyArray<AnyRichContent>,
    toResponse: (value: A, addresses: ContentAssetAddresses) => B,
  ) =>
  (value: A) =>
    Effect.map(
      ContentAssetService.use(service => service.sign(contentsOf(value))),
      addresses => toResponse(value, addresses),
    )

export const withPageContentAssetAddresses = <A, B>(
  contentsOf: (item: A) => ReadonlyArray<AnyRichContent>,
  toResponse: (item: A, addresses: ContentAssetAddresses) => B,
) =>
  withContentAssetAddresses(
    (page: CursorPage<A>) => page.data.flatMap(contentsOf),
    (page, addresses) => mapCursorPage(page, item => toResponse(item, addresses)),
  )

export const withOffsetPageContentAssetAddresses = <A, B>(
  contentsOf: (item: A) => ReadonlyArray<AnyRichContent>,
  toResponse: (item: A, addresses: ContentAssetAddresses) => B,
) =>
  withContentAssetAddresses(
    (page: OffsetPage<A>) => page.data.flatMap(contentsOf),
    (page, addresses) => mapOffsetPage(page, item => toResponse(item, addresses)),
  )

export const toResolvedRichContentResponse = (
  content: AnyRichContent,
  addresses: ContentAssetAddresses,
): ResolvedRichContent => ({
  content,
  assets: imageAssetIds(content).map(id => ({ id, url: addresses.get(id) ?? null })),
})
