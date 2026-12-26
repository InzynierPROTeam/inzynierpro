import {
  type CatalogueDocumentFragment as CatalogueDocumentFragmentDto,
  type ContentDocument as ContentDocumentDto,
} from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Option } from 'effect'
import * as SharedSectionResponseMapper from '~backend/modules/sources/http/SharedSectionResponseMapper.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import { type ContentDocument, type DocumentFragment } from '../domain/ReferenceCatalogueModel.js'

export const toContentDocumentResponse = (document: ContentDocument): ContentDocumentDto => ({
  ...document,
  currentEdition: Option.getOrNull(
    Option.map(document.currentEdition, edition => ({
      ...edition,
      pageCount: Option.getOrNull(edition.pageCount),
    })),
  ),
})

export const toDocumentFragmentResponse = (
  fragment: DocumentFragment,
  addresses: ContentAssetAddresses,
): CatalogueDocumentFragmentDto => ({
  edition: fragment.edition,
  sections: SharedSectionResponseMapper.toResponses(fragment.sections, addresses),
})
