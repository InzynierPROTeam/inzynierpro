import type { WrittenDraftContent as WrittenDraftContentDto } from '@inzpro/api-contracts/modules/written-content/requests'

import type { WrittenDraftContent } from '../domain/written-draft.model.js'
import { toDraftReferences } from './question-drafts.mappers.js'

export const toDraftContent = ({
  body,
  answers,
  explanation,
  references,
}: WrittenDraftContentDto): WrittenDraftContent => ({
  body,
  answers,
  explanation,
  references: toDraftReferences(references),
})
