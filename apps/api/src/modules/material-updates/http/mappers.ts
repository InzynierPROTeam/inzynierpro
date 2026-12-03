import type { ChangedOralQuestion as ChangedOralQuestionDto } from '@inzpro/api-contracts/modules/material-updates/responses'
import type { ContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { toResolvedRichContentDto } from '~api/modules/learning-content/http/mappers.js'

import type { ChangedOralQuestion } from '../domain/changed-question.model.js'

export const toChangedOralQuestionDto = (
  question: ChangedOralQuestion,
  addresses: ContentAssetAddresses,
): ChangedOralQuestionDto => ({
  ...question,
  body: toResolvedRichContentDto(question.body, addresses),
})
