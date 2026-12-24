import type {
  ContentUpload as ContentUploadDto,
  LinkedOralQuestion as LinkedOralQuestionDto,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import type { LinkedOralQuestion } from '~backend/modules/learning-content/domain/LinkedQuestionModel.js'
import { toResolvedRichContentDto } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'
import type { IssuedContentUpload } from '~backend/runtime/storage/StoredFileModel.js'

export const toContentUploadDto = ({
  assetId,
  uploadUrl,
  expiresAt,
}: IssuedContentUpload): ContentUploadDto => ({
  assetId,
  uploadUrl,
  expiresAt: dateTimeUtcToUtcIsoDateTime(expiresAt),
})

export const toLinkedOralQuestionDto = (
  question: LinkedOralQuestion,
  addresses: ContentAssetAddresses,
): LinkedOralQuestionDto => ({
  ...question,
  body: toResolvedRichContentDto(question.body, addresses),
})
