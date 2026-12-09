import type {
  ChangedOralQuestion as ChangedOralQuestionDto,
  ChangedWrittenQuestion as ChangedWrittenQuestionDto,
} from '@inzpro/api-contracts/modules/material-updates/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import type { ContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { toResolvedRichContentDto } from '~api/modules/learning-content/http/mappers.js'

import type {
  ChangedOralQuestion,
  ChangedWrittenQuestion,
} from '../domain/changed-question.model.js'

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
