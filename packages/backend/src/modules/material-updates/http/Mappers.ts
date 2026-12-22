import type {
  ChangedOralQuestion as ChangedOralQuestionDto,
  ChangedWrittenQuestion as ChangedWrittenQuestionDto,
} from '@inzpro/api-contracts/modules/material-updates/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import type { ContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetService.js'
import { toResolvedRichContentDto } from '~backend/modules/learning-content/http/Mappers.js'

import type {
  ChangedOralQuestion,
  ChangedWrittenQuestion,
} from '../domain/ChangedQuestionModel.js'

export const toChangedWrittenQuestionDto = (
  question: ChangedWrittenQuestion,
): ChangedWrittenQuestionDto => ({
  ...question,
  changedAt: dateTimeUtcToUtcIsoDateTime(question.changedAt),
})

export const toChangedOralQuestionDto = (
  question: ChangedOralQuestion,
  addresses: ContentAssetAddresses,
): ChangedOralQuestionDto => ({
  ...question,
  changedAt: dateTimeUtcToUtcIsoDateTime(question.changedAt),
  body: toResolvedRichContentDto(question.body, addresses),
})
