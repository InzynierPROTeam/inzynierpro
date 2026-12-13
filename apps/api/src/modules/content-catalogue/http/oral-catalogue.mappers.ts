import {
  type OralQuestionDetails as OralQuestionDetailsDto,
  type OralQuestionSummary as OralQuestionSummaryDto,
  type OralRegionalLink as OralRegionalLinkDto,
  type OralRevision as OralRevisionDto,
  type OralStructureChange as OralStructureChangeDto,
} from '@inzpro/api-contracts/modules/oral-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import { type ContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { toResolvedRichContentDto } from '~api/modules/learning-content/http/mappers.js'

import {
  type OralQuestionDetails,
  type OralQuestionSummary,
  type OralRegionalLink,
  type OralRevision,
  type OralStructureChange,
} from '../domain/oral-catalogue.model.js'
import {
  toRevisionReferenceDto,
  toRevisionSummaryDto,
  toVerificationDto,
} from './catalogue.mappers.js'

export const toOralQuestionSummaryDto = (
  question: OralQuestionSummary,
): OralQuestionSummaryDto => ({
  ...question,
  updatedAt: dateTimeUtcToUtcIsoDateTime(question.updatedAt),
})

export const toOralQuestionDetailsDto = (
  question: OralQuestionDetails,
): OralQuestionDetailsDto => ({
  questionId: question.questionId,
  category: { id: question.categoryId, name: question.categoryName },
  position: question.position,
  state: question.state,
  publishedRevisionId: Option.getOrNull(question.publishedRevisionId),
  draft: Option.getOrNull(
    Option.all({ revisionId: question.draftRevisionId, version: question.draftVersion }),
  ),
  paths: question.paths,
  knowledgeChecksToReapprove: question.knowledgeChecksToReapprove,
})

export const toOralRevisionDto = (
  revision: OralRevision,
  addresses: ContentAssetAddresses,
): OralRevisionDto => ({
  ...toRevisionSummaryDto(revision),
  version: revision.version,
  body: toResolvedRichContentDto(revision.body, addresses),
  answer: toResolvedRichContentDto(revision.answer, addresses),
  withdrawalReason: Option.getOrNull(revision.withdrawalReason),
  references: revision.references.map(toRevisionReferenceDto),
  verification: toVerificationDto(revision),
  hardCount: revision.hardCount,
  mediumCount: revision.mediumCount,
  easyCount: revision.easyCount,
})

export const toOralStructureChangeDto = (change: OralStructureChange): OralStructureChangeDto => ({
  ...change,
  label: Option.getOrNull(change.label),
  previousPosition: Option.getOrNull(change.previousPosition),
  position: Option.getOrNull(change.position),
  actorName: Option.getOrNull(change.actorName),
  changedAt: dateTimeUtcToUtcIsoDateTime(change.changedAt),
})

export const toOralRegionalLinkDto = (link: OralRegionalLink): OralRegionalLinkDto => ({
  ...link,
  recalledSetId: Option.getOrNull(link.recalledSetId),
  sourceKind: Option.getOrNull(link.sourceKind),
})
