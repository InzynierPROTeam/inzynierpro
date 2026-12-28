import type {
  KnowledgeCheck as KnowledgeCheckDto,
  KnowledgeCheckRevision as KnowledgeCheckRevisionDto,
  KnowledgeCheckSummary as KnowledgeCheckSummaryDto,
  PublishedKnowledgeCheckRevision as PublishedKnowledgeCheckRevisionDto,
} from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import { toResolvedRichContentResponse } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type {
  KnowledgeCheck,
  KnowledgeCheckRevision,
  KnowledgeCheckSummary,
  PublishedKnowledgeCheckRevision,
} from '../domain/KnowledgeCheckCatalogueModel.js'

const toRevisionResponse = (
  revision: Omit<KnowledgeCheckRevision, 'checkId' | 'published' | 'version'>,
  addresses: ContentAssetAddresses,
): KnowledgeCheckRevisionDto => ({
  revisionId: revision.revisionId,
  format: revision.format,
  prompt: revision.prompt,
  options: revision.options,
  explanation: toResolvedRichContentResponse(revision.explanation, addresses),
  withdrawnAt: Option.getOrNull(Option.map(revision.withdrawnAt, dateTimeUtcToUtcIsoDateTime)),
  withdrawalReason: Option.getOrNull(revision.withdrawalReason),
})

export const publishedRevisionContents = (revision: PublishedKnowledgeCheckRevision) => [
  revision.explanation,
]

export const toPublishedRevisionResponse = (
  revision: PublishedKnowledgeCheckRevision,
  addresses: ContentAssetAddresses,
): PublishedKnowledgeCheckRevisionDto => ({
  ...toRevisionResponse(revision, addresses),
  publishedAt: dateTimeUtcToUtcIsoDateTime(revision.publishedAt),
})

export const knowledgeCheckContents = (check: KnowledgeCheck) =>
  [check.published, check.draft].flatMap(revision =>
    Option.toArray(Option.map(revision, value => value.explanation)),
  )

export const toKnowledgeCheckSummaryResponse = (
  summary: KnowledgeCheckSummary,
): KnowledgeCheckSummaryDto => ({
  ...summary,
  updatedAt: dateTimeUtcToUtcIsoDateTime(summary.updatedAt),
})

export const toKnowledgeCheckResponse = (
  check: KnowledgeCheck,
  addresses: ContentAssetAddresses,
): KnowledgeCheckDto => ({
  checkId: check.checkId,
  toReapprove: check.toReapprove,
  published: Option.getOrNull(
    Option.map(check.published, revision => toRevisionResponse(revision, addresses)),
  ),
  draft: Option.getOrNull(
    Option.map(check.draft, revision => ({
      ...toRevisionResponse(revision, addresses),
      version: revision.version,
    })),
  ),
})
