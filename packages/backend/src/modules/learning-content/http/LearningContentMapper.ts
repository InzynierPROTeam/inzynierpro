import type { DraftReference } from '@inzpro/api-contracts/modules/learning-content/requests'
import type {
  ContentUpload as ContentUploadDto,
  LinkedOralQuestion as LinkedOralQuestionDto,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import { toResolvedRichContentDto } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'
import type { IssuedContentUpload } from '~backend/runtime/storage/StoredFileModel.js'

import type { LinkedOralQuestion } from '../domain/LinkedQuestion.js'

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

export const toDraftReferences = (references: ReadonlyArray<DraftReference>) =>
  references.map(reference => ({
    ...reference,
    address: Option.fromNullOr(reference.address),
    page: Option.fromNullOr(reference.page),
  }))
