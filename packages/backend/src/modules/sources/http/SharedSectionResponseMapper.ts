import type { DocumentSection as DocumentSectionDto } from '@inzpro/api-contracts/modules/learning-content/responses'
import { Option } from 'effect'
import * as ResolvedRichContentMapper from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { DocumentSection } from '../domain/ReferenceDocumentModel.js'

export const toResponse = (
  section: DocumentSection,
  addresses: ContentAssetAddresses,
): DocumentSectionDto => ({
  address: section.address,
  parentAddress: Option.getOrNull(section.parentAddress),
  title: Option.getOrNull(section.title),
  marker: Option.getOrNull(section.marker),
  status: section.status,
  content: Option.match(section.content, {
    onNone: () => null,
    onSome: content => ResolvedRichContentMapper.toResolvedRichContentResponse(content, addresses),
  }),
})

export const toResponses = (
  sections: ReadonlyArray<DocumentSection>,
  addresses: ContentAssetAddresses,
): ReadonlyArray<DocumentSectionDto> => sections.map(section => toResponse(section, addresses))
