import {
  type OralQuestionDetails as OralQuestionDetailsDto,
  type OralQuestionSummary as OralQuestionSummaryDto,
  type OralRegionalLink as OralRegionalLinkDto,
  type OralRevision as OralRevisionDto,
  type OralStructureChange as OralStructureChangeDto,
} from '@inzpro/api-contracts/modules/oral-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import { toResolvedRichContentResponse } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import * as ExamReportPolicy from '../domain/ExamReportPolicy.js'
import {
  type OralQuestionDetails,
  type OralQuestionSummary,
  type OralRegionalLink,
  type OralRevision,
  type OralStructureChange,
} from '../domain/OralCatalogueModel.js'
import * as CatalogueResponseMapper from './CatalogueResponseMapper.js'

export const toOralQuestionSummaryResponse = (
  question: OralQuestionSummary,
): OralQuestionSummaryDto => ({
  ...question,
  updatedAt: dateTimeUtcToUtcIsoDateTime(question.updatedAt),
})

export const toOralQuestionDetailsResponse = (
  question: OralQuestionDetails,
): OralQuestionDetailsDto => ({
  questionId: question.questionId,
  category: { id: question.categoryId, name: question.categoryName },
  position: question.position,
  state: question.state,
  publishedRevisionId: Option.getOrNull(question.publishedRevisionId),
  draft: Option.getOrNull(
    Option.all({
      revisionId: question.draftRevisionId,
      version: question.draftVersion,
    }),
  ),
  examReports: ExamReportPolicy.summarizeReports(question.examReports),
  paths: question.paths,
  knowledgeChecksToReapprove: question.knowledgeChecksToReapprove,
})

export const toOralRevisionResponse = (
  revision: OralRevision,
  addresses: ContentAssetAddresses,
): OralRevisionDto => ({
  ...CatalogueResponseMapper.toRevisionSummaryResponse(revision),
  version: revision.version,
  body: toResolvedRichContentResponse(revision.body, addresses),
  classification: Option.getOrNull(
    Option.map(revision.classification, CatalogueResponseMapper.toOralClassificationResponse),
  ),
  expansion: Option.getOrNull(
    Option.map(revision.expansion, value => toResolvedRichContentResponse(value, addresses)),
  ),
  answer: toResolvedRichContentResponse(revision.answer, addresses),
  withdrawalReason: Option.getOrNull(revision.withdrawalReason),
  references: revision.references.map(CatalogueResponseMapper.toRevisionReferenceResponse),
  review: revision.review ? CatalogueResponseMapper.toDraftReviewResponse(revision.review) : null,
  blocker: revision.blocker ?? null,
  verification: CatalogueResponseMapper.toVerificationResponse(revision),
  hardCount: revision.hardCount,
  mediumCount: revision.mediumCount,
  easyCount: revision.easyCount,
})

export const toOralStructureChangeResponse = (
  change: OralStructureChange,
): OralStructureChangeDto => ({
  ...change,
  label: Option.getOrNull(change.label),
  previousPosition: Option.getOrNull(change.previousPosition),
  position: Option.getOrNull(change.position),
  actorName: Option.getOrNull(change.actorName),
  changedAt: dateTimeUtcToUtcIsoDateTime(change.changedAt),
})

export const toOralRegionalLinkResponse = (link: OralRegionalLink): OralRegionalLinkDto => ({
  ...link,
  recalledSetId: Option.getOrNull(link.recalledSetId),
  sourceKind: Option.getOrNull(link.sourceKind),
})
