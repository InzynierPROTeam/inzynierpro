import type {
  ChangedOralQuestion as ChangedOralQuestionDto,
  ChangedWrittenQuestion as ChangedWrittenQuestionDto,
} from '@inzpro/api-contracts/modules/material-updates/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { toResolvedRichContentResponse } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { ChangedOralQuestion, ChangedWrittenQuestion } from '../domain/ChangedQuestion.js'

export const toChangedWrittenQuestionResponse = (
  question: ChangedWrittenQuestion,
): ChangedWrittenQuestionDto => ({
  ...question,
  changedAt: dateTimeUtcToUtcIsoDateTime(question.changedAt),
})

export const toChangedOralQuestionResponse = (
  question: ChangedOralQuestion,
  addresses: ContentAssetAddresses,
): ChangedOralQuestionDto => ({
  ...question,
  changedAt: dateTimeUtcToUtcIsoDateTime(question.changedAt),
  body: toResolvedRichContentResponse(question.body, addresses),
})
