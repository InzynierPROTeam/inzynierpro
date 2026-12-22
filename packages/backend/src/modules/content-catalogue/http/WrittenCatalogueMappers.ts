import {
  type WrittenPathChangeEntry as WrittenPathChangeEntryDto,
  type WrittenQuestionDetails as WrittenQuestionDetailsDto,
  type WrittenQuestionSummary as WrittenQuestionSummaryDto,
  type WrittenRevision as WrittenRevisionDto,
} from '@inzpro/api-contracts/modules/written-content/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import type { ContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetService.js'
import { toResolvedRichContentDto } from '~backend/modules/learning-content/http/Mappers.js'

import {
  type WrittenPathChangeEntry,
  type WrittenQuestionDetails,
  type WrittenQuestionSummary,
  type WrittenRevision,
} from '../domain/WrittenCatalogueModel.js'
import {
  toRevisionReferenceDto,
  toRevisionSummaryDto,
  toVerificationDto,
} from './CatalogueMappers.js'

export const toWrittenQuestionSummaryDto = (
  question: WrittenQuestionSummary,
): WrittenQuestionSummaryDto => ({
  ...question,
  updatedAt: dateTimeUtcToUtcIsoDateTime(question.updatedAt),
})

export const toWrittenQuestionDetailsDto = (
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
    Option.all({ revisionId: question.draftRevisionId, version: question.draftVersion }),
  ),
  paths: question.paths,
})

export const toWrittenRevisionDto = (
  revision: WrittenRevision,
  addresses: ContentAssetAddresses,
): WrittenRevisionDto => ({
  ...toRevisionSummaryDto(revision),
  version: revision.version,
  body: revision.body,
  answers: revision.answers,
  explanation: toResolvedRichContentDto(revision.explanation, addresses),
  withdrawalReason: Option.getOrNull(revision.withdrawalReason),
  references: revision.references.map(toRevisionReferenceDto),
  verification: toVerificationDto(revision),
  answerCount: revision.answerCount,
  correctCount: revision.correctCount,
})

export const toWrittenPathChangeEntryDto = (
  entry: WrittenPathChangeEntry,
): WrittenPathChangeEntryDto => ({
  ...entry,
  actorName: Option.getOrNull(entry.actorName),
  changedAt: dateTimeUtcToUtcIsoDateTime(entry.changedAt),
})
