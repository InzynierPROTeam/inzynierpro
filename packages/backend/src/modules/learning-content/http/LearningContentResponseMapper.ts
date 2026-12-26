import type {
  ContentUpload as ContentUploadDto,
  LinkedOralQuestion as LinkedOralQuestionDto,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { toResolvedRichContentResponse } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'
import type { IssuedContentUpload } from '~backend/runtime/storage/StoredFileModel.js'

import type { LinkedOralQuestion } from '../domain/LinkedQuestion.js'

export const toContentUploadResponse = ({
  assetId,
  uploadUrl,
  expiresAt,
}: IssuedContentUpload): ContentUploadDto => ({
  assetId,
  uploadUrl,
  expiresAt: dateTimeUtcToUtcIsoDateTime(expiresAt),
})

export const toLinkedOralQuestionResponse = (
  question: LinkedOralQuestion,
  addresses: ContentAssetAddresses,
): LinkedOralQuestionDto => ({
  ...question,
  body: toResolvedRichContentResponse(question.body, addresses),
})
