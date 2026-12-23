import type {
  DocumentSection as DocumentSectionDto,
  QuestionReference as QuestionReferenceDto,
  ReferenceExcerpt as ReferenceExcerptDto,
  ResolvedRichContent,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { excerptUnit } from '@inzpro/domain/modules/learning-content/question-reference'
import { imageAssetIds, type AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { QuestionReference, ReferenceExcerpt } from '../domain/QuestionReferenceModel.js'
import type { DocumentSection } from '../domain/ReferenceDocumentModel.js'

export const toResolvedRichContentDto = (
  content: AnyRichContent,
  addresses: ContentAssetAddresses,
): ResolvedRichContent => ({
  content,
  assets: imageAssetIds(content).map(id => ({ id, url: addresses.get(id) ?? null })),
})

export const toDocumentSectionDtos = (
  sections: ReadonlyArray<DocumentSection>,
  addresses: ContentAssetAddresses,
): ReadonlyArray<DocumentSectionDto> =>
  sections.map(section => toDocumentSectionDto(section, addresses))

export const toDocumentSectionDto = (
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
    onSome: content => toResolvedRichContentDto(content, addresses),
  }),
})

const toReferenceExcerptDto = (
  excerpt: ReferenceExcerpt,
  addresses: ContentAssetAddresses,
): ReferenceExcerptDto => ({
  items: excerpt.items.map(item =>
    item.kind === excerptUnit
      ? { ...item, section: toDocumentSectionDto(item.section, addresses) }
      : item,
  ),
  includesSiblings: excerpt.includesSiblings,
})

export const toQuestionReferenceDto = (
  reference: QuestionReference,
  addresses: ContentAssetAddresses,
): QuestionReferenceDto => {
  const dto: QuestionReferenceDto = {
    document: {
      code: reference.documentCode,
      abbreviation: reference.documentAbbreviation,
      title: reference.documentTitle,
    },
    address: Option.getOrNull(reference.address),
    page: Option.getOrNull(reference.page),
    kind: reference.kind,
    isCritical: reference.isCritical,
    isLinked: reference.isLinked,
    excerpt: Option.match(reference.excerpt, {
      onNone: () => null,
      onSome: excerpt => toReferenceExcerptDto(excerpt, addresses),
    }),
  }

  return Option.isSome(reference.historicalEditionId)
    ? { ...dto, historicalEditionId: reference.historicalEditionId.value }
    : dto
}
