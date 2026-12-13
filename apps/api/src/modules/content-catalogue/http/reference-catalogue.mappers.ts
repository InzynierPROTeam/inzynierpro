import {
  type CatalogueDocumentFragment as CatalogueDocumentFragmentDto,
  type ContentDocument as ContentDocumentDto,
} from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Option } from 'effect'
import { type ContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { toDocumentSectionDtos } from '~api/modules/learning-content/http/mappers.js'

import { type ContentDocument, type DocumentFragment } from '../domain/reference-catalogue.model.js'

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
