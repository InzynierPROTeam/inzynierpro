import type {
  QuestionReference as QuestionReferenceDto,
  ReferenceExcerpt as ReferenceExcerptDto,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { excerptUnit } from '@inzpro/domain/modules/learning-content/question-reference'
import { Option } from 'effect'
import * as SharedSectionResponseMapper from '~backend/modules/sources/http/SharedSectionResponseMapper.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { QuestionReference, ReferenceExcerpt } from '../domain/QuestionReference.js'

const toReferenceExcerptResponse = (
  excerpt: ReferenceExcerpt,
  addresses: ContentAssetAddresses,
): ReferenceExcerptDto => ({
  items: excerpt.items.map(item =>
    item.kind === excerptUnit
      ? { ...item, section: SharedSectionResponseMapper.toResponse(item.section, addresses) }
      : item,
  ),
  includesSiblings: excerpt.includesSiblings,
})

export const toQuestionReferenceResponse = (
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
      onSome: excerpt => toReferenceExcerptResponse(excerpt, addresses),
    }),
  }

  return Option.isSome(reference.historicalEditionId)
    ? { ...dto, historicalEditionId: reference.historicalEditionId.value }
    : dto
}
