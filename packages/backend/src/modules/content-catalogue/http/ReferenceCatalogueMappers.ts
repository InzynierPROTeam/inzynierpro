import {
  type CatalogueDocumentFragment as CatalogueDocumentFragmentDto,
  type ContentDocument as ContentDocumentDto,
} from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Option } from 'effect'
import type { ContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetService.js'
import { toDocumentSectionDtos } from '~backend/modules/learning-content/http/Mappers.js'

import { type ContentDocument, type DocumentFragment } from '../domain/ReferenceCatalogueModel.js'

export const toContentDocumentDto = (document: ContentDocument): ContentDocumentDto => ({
  ...document,
  currentEdition: Option.getOrNull(
    Option.map(document.currentEdition, edition => ({
      ...edition,
      pageCount: Option.getOrNull(edition.pageCount),
    })),
  ),
})

export const toDocumentFragmentDto = (
  fragment: DocumentFragment,
  addresses: ContentAssetAddresses,
): CatalogueDocumentFragmentDto => ({
  edition: fragment.edition,
  sections: toDocumentSectionDtos(fragment.sections, addresses),
})
