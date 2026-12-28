import { DateTimeUtc } from '@inzpro/domain/common/date-time'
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
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { type Option, Schema } from 'effect'

export const KnowledgeCheckHead = Schema.Struct({
  checkId: OralKnowledgeCheckId,
  toReapprove: Schema.Boolean,
})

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
  updatedAt: DateTimeUtc,
})

export type KnowledgeCheckSummary = typeof KnowledgeCheckSummary.Type

export const KnowledgeCheckOptionRow = Schema.Struct({
  revisionId: OralKnowledgeCheckRevisionId,
  id: OralKnowledgeCheckOptionId,
  text: Schema.NonEmptyString,
  isCorrect: Schema.Boolean,
})

export const KnowledgeCheckRevisionHead = Schema.Struct({
  checkId: OralKnowledgeCheckId,
  revisionId: OralKnowledgeCheckRevisionId,
  published: Schema.Boolean,
  version: QuestionDraftVersion,
  format: KnowledgeCheckFormat,
  prompt: Schema.NonEmptyString,
  explanation: AnyRichContent,
  withdrawnAt: Schema.OptionFromNullOr(DateTimeUtc),
  withdrawalReason: Schema.OptionFromNullOr(Schema.String),
})

type KnowledgeCheckOptions = {
  readonly options: ReadonlyArray<Omit<typeof KnowledgeCheckOptionRow.Type, 'revisionId'>>
}

export type KnowledgeCheckRevision = typeof KnowledgeCheckRevisionHead.Type & KnowledgeCheckOptions

export const PublishedKnowledgeCheckRevisionHead = Schema.Struct({
  revisionId: OralKnowledgeCheckRevisionId,
  format: KnowledgeCheckFormat,
  prompt: Schema.NonEmptyString,
  explanation: AnyRichContent,
  publishedAt: DateTimeUtc,
  withdrawnAt: Schema.OptionFromNullOr(DateTimeUtc),
  withdrawalReason: Schema.OptionFromNullOr(Schema.String),
})

export type PublishedKnowledgeCheckRevision = typeof PublishedKnowledgeCheckRevisionHead.Type &
  KnowledgeCheckOptions

export type KnowledgeCheck = typeof KnowledgeCheckHead.Type & {
  readonly published: Option.Option<KnowledgeCheckRevision>
  readonly draft: Option.Option<KnowledgeCheckRevision>
}
