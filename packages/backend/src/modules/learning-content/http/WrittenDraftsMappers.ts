import type { WrittenDraftContent as WrittenDraftContentDto } from '@inzpro/api-contracts/modules/written-content/requests'

import type { WrittenDraftContent } from '../domain/WrittenDraftModel.js'
import { toDraftReferences } from './QuestionDraftsMappers.js'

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
