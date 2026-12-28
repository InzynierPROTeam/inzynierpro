import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  KnowledgeCheckFormat,
  OralKnowledgeCheckId,
  OralKnowledgeCheckOptionId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  QuestionDraftVersion,
  QuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { WorkItemCount } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { ResolvedRichContent } from '~api-contracts/modules/learning-content/responses.js'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const KnowledgeCheckSummary = Schema.Struct({
  checkId: OralKnowledgeCheckId,
  questionId: OralQuestionId,
  categoryName: Schema.NonEmptyString,
  format: KnowledgeCheckFormat,
  prompt: Schema.NonEmptyString,
  state: QuestionState,
  hasDraft: Schema.Boolean,
  toReapprove: Schema.Boolean,
  openWorkItemCount: WorkItemCount,
  updatedAt: UtcIsoDateTime,
})

export type KnowledgeCheckSummary = typeof KnowledgeCheckSummary.Type

export const KnowledgeCheckCatalogueResponse = OffsetPaginatedResponse(KnowledgeCheckSummary)

export const KnowledgeCheckRevision = Schema.Struct({
  revisionId: OralKnowledgeCheckRevisionId,
  format: KnowledgeCheckFormat,
  prompt: Schema.NonEmptyString,
  options: Schema.Array(
    Schema.Struct({
      id: OralKnowledgeCheckOptionId,
      text: Schema.NonEmptyString,
      isCorrect: Schema.Boolean,
    }),
  ),
  explanation: ResolvedRichContent,
  withdrawnAt: Schema.NullOr(UtcIsoDateTime),
  withdrawalReason: Schema.NullOr(Schema.String),
})

export type KnowledgeCheckRevision = typeof KnowledgeCheckRevision.Type

export const PublishedKnowledgeCheckRevision = Schema.Struct({
  ...KnowledgeCheckRevision.fields,
  publishedAt: UtcIsoDateTime,
})

export type PublishedKnowledgeCheckRevision = typeof PublishedKnowledgeCheckRevision.Type

export const KnowledgeCheckRevisionsResponse = OffsetPaginatedResponse(
  PublishedKnowledgeCheckRevision,
)

export const KnowledgeCheckDraftRevision = Schema.Struct({
  ...KnowledgeCheckRevision.fields,
  version: QuestionDraftVersion,
})

export type KnowledgeCheckDraftRevision = typeof KnowledgeCheckDraftRevision.Type

export const KnowledgeCheck = Schema.Struct({
  checkId: OralKnowledgeCheckId,
  published: Schema.NullOr(KnowledgeCheckRevision),
  draft: Schema.NullOr(KnowledgeCheckDraftRevision),
  toReapprove: Schema.Boolean,
})

export type KnowledgeCheck = typeof KnowledgeCheck.Type

export const KnowledgeChecksResponse = OffsetPaginatedResponse(KnowledgeCheck)

export const KnowledgeCheckDraftRef = Schema.Struct({
  questionId: OralQuestionId,
  checkId: OralKnowledgeCheckId,
  revisionId: OralKnowledgeCheckRevisionId,
  version: QuestionDraftVersion,
})

export type KnowledgeCheckDraftRef = typeof KnowledgeCheckDraftRef.Type

export const DiscardedKnowledgeCheckDraft = Schema.Struct({ checkRemoved: Schema.Boolean })
