import type {
  QuestionPathChangeEntry as QuestionPathChangeEntryDto,
  QuestionWorkItem as QuestionWorkItemDto,
  WrittenQuestionDetails as WrittenQuestionDetailsDto,
  WrittenQuestionSummary as WrittenQuestionSummaryDto,
  WrittenRevision as WrittenRevisionDto,
  WrittenRevisionSummary as WrittenRevisionSummaryDto,
} from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import type { ContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { toResolvedRichContentDto } from '~api/modules/learning-content/http/mappers.js'

import type {
  LinkedWorkItem,
  PathChangeEntry,
  QuestionDetails,
  QuestionSummary,
  Revision,
  RevisionSummary,
} from '../domain/content-catalogue.model.js'

export const toQuestionSummaryDto = (question: QuestionSummary): WrittenQuestionSummaryDto => ({
  ...question,
  updatedAt: dateTimeUtcToUtcIsoDateTime(question.updatedAt),
})

export const toQuestionDetailsDto = (question: QuestionDetails): WrittenQuestionDetailsDto => ({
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

export const toRevisionSummaryDto = (revision: RevisionSummary): WrittenRevisionSummaryDto => ({
  revisionId: revision.revisionId,
  changeKind: Option.getOrNull(revision.changeKind),
  origin: revision.origin,
  authorName: Option.getOrNull(revision.authorName),
  createdAt: dateTimeUtcToUtcIsoDateTime(revision.createdAt),
  publishedAt: Option.getOrNull(Option.map(revision.publishedAt, dateTimeUtcToUtcIsoDateTime)),
  withdrawnAt: Option.getOrNull(Option.map(revision.withdrawnAt, dateTimeUtcToUtcIsoDateTime)),
  isCurrent: revision.isCurrent,
})

export const toRevisionDto = (
  revision: Revision,
  addresses: ContentAssetAddresses,
): WrittenRevisionDto => ({
  ...toRevisionSummaryDto(revision),
  version: revision.version,
  body: revision.body,
  answers: revision.answers,
  explanation: toResolvedRichContentDto(revision.explanation, addresses),
  withdrawalReason: Option.getOrNull(revision.withdrawalReason),
  answerCount: revision.answerCount,
  correctCount: revision.correctCount,
})

export const toPathChangeEntryDto = (entry: PathChangeEntry): QuestionPathChangeEntryDto => ({
  ...entry,
  actorName: Option.getOrNull(entry.actorName),
  changedAt: dateTimeUtcToUtcIsoDateTime(entry.changedAt),
})

export const toQuestionWorkItemDto = (item: LinkedWorkItem): QuestionWorkItemDto => ({
  ...item,
  title: Option.getOrNull(item.title),
  createdAt: dateTimeUtcToUtcIsoDateTime(item.createdAt),
})
