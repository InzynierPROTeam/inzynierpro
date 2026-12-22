import { type AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Effect } from 'effect'
import { type CursorPage, mapCursorPage } from '~backend/database/CursorPagination.js'
import { type OffsetPage, mapOffsetPage } from '~backend/database/OffsetPagination.js'

import { ContentAssetService, type ContentAssetAddresses } from './ContentAssetService.js'

export const withContentAssetAddresses =
  <A, B>(
    contentsOf: (value: A) => ReadonlyArray<AnyRichContent>,
    toDto: (value: A, addresses: ContentAssetAddresses) => B,
  ) =>
  (value: A) =>
    Effect.map(
      ContentAssetService.use(service => service.sign(contentsOf(value))),
      addresses => toDto(value, addresses),
    )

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
