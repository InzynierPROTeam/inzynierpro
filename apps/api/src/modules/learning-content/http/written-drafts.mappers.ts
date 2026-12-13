import type { WrittenDraftContent as WrittenDraftContentDto } from '@inzpro/api-contracts/modules/learning-content/requests'
import { Option } from 'effect'

import type { WrittenDraftContent } from '../domain/written-draft.model.js'

export const toDraftContent = ({
  body,
  answers,
  explanation,
  references,
}: WrittenDraftContentDto): WrittenDraftContent => ({
  body,
  answers,
  explanation,
  references: references.map(reference => ({
    ...reference,
    address: Option.fromNullOr(reference.address),
    page: Option.fromNullOr(reference.page),
  })),
})
