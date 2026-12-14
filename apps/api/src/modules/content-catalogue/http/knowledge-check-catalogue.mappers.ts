import type {
  KnowledgeCheck as KnowledgeCheckDto,
  KnowledgeCheckRevision as KnowledgeCheckRevisionDto,
  KnowledgeCheckSummary as KnowledgeCheckSummaryDto,
} from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import type { ContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { toResolvedRichContentDto } from '~api/modules/learning-content/http/mappers.js'

import type {
  KnowledgeCheck,
  KnowledgeCheckRevision,
  KnowledgeCheckSummary,
} from '../domain/knowledge-check-catalogue.model.js'

const toRevisionDto = (
  revision: KnowledgeCheckRevision,
  addresses: ContentAssetAddresses,
): KnowledgeCheckRevisionDto => ({
  revisionId: revision.revisionId,
  format: revision.format,
  prompt: revision.prompt,
  options: revision.options,
  explanation: toResolvedRichContentDto(revision.explanation, addresses),
  withdrawnAt: Option.getOrNull(Option.map(revision.withdrawnAt, dateTimeUtcToUtcIsoDateTime)),
  withdrawalReason: Option.getOrNull(revision.withdrawalReason),
})

export const knowledgeCheckContents = (check: KnowledgeCheck) =>
  [check.published, check.draft].flatMap(revision =>
    Option.toArray(Option.map(revision, value => value.explanation)),
  )

export const toKnowledgeCheckSummaryDto = (
  summary: KnowledgeCheckSummary,
): KnowledgeCheckSummaryDto => ({
  ...summary,
  updatedAt: dateTimeUtcToUtcIsoDateTime(summary.updatedAt),
})

export const toKnowledgeCheckDto = (
  check: KnowledgeCheck,
  addresses: ContentAssetAddresses,
): KnowledgeCheckDto => ({
  checkId: check.checkId,
  toReapprove: check.toReapprove,
  published: Option.getOrNull(
    Option.map(check.published, revision => toRevisionDto(revision, addresses)),
  ),
  draft: Option.getOrNull(
    Option.map(check.draft, revision => ({
      ...toRevisionDto(revision, addresses),
      version: revision.version,
    })),
  ),
})
