import {
  type WrittenPathChangeEntry as WrittenPathChangeEntryDto,
  type WrittenQuestionDetails as WrittenQuestionDetailsDto,
  type WrittenQuestionSummary as WrittenQuestionSummaryDto,
  type WrittenRevision as WrittenRevisionDto,
} from '@inzpro/api-contracts/modules/written-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import { toResolvedRichContentResponse } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import * as ExamReportPolicy from '../domain/ExamReportPolicy.js'
import {
  type WrittenPathChangeEntry,
  type WrittenQuestionDetails,
  type WrittenQuestionSummary,
  type WrittenRevision,
} from '../domain/WrittenCatalogueModel.js'
import * as CatalogueResponseMapper from './CatalogueResponseMapper.js'

export const toWrittenQuestionSummaryResponse = (
  question: WrittenQuestionSummary,
): WrittenQuestionSummaryDto => ({
  ...question,
  updatedAt: dateTimeUtcToUtcIsoDateTime(question.updatedAt),
})

export const toWrittenQuestionDetailsResponse = (
  question: WrittenQuestionDetails,
): WrittenQuestionDetailsDto => ({
  questionId: question.questionId,
  document: {
    id: question.documentId,
    abbreviation: question.documentAbbreviation,
    title: question.documentTitle,
  },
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
})

export const toWrittenRevisionResponse = (
  revision: WrittenRevision,
  addresses: ContentAssetAddresses,
): WrittenRevisionDto => ({
  ...CatalogueResponseMapper.toRevisionSummaryResponse(revision),
  version: revision.version,
  body: revision.body,
  answers: revision.answers,
  classification: Option.getOrNull(
    Option.map(revision.classification, CatalogueResponseMapper.toWrittenClassificationResponse),
  ),
  explanation: toResolvedRichContentResponse(revision.explanation, addresses),
  withdrawalReason: Option.getOrNull(revision.withdrawalReason),
  references: revision.references.map(CatalogueResponseMapper.toRevisionReferenceResponse),
  review: revision.review ? CatalogueResponseMapper.toDraftReviewResponse(revision.review) : null,
  blocker: revision.blocker ?? null,
  verification: CatalogueResponseMapper.toVerificationResponse(revision),
  answerCount: revision.answerCount,
  correctCount: revision.correctCount,
})

export const toWrittenPathChangeEntryResponse = (
  entry: WrittenPathChangeEntry,
): WrittenPathChangeEntryDto => ({
  ...entry,
  actorName: Option.getOrNull(entry.actorName),
  changedAt: dateTimeUtcToUtcIsoDateTime(entry.changedAt),
})
