import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  LearnerAnswerCount,
  QuestionDraftState,
  QuestionDraftVersion,
  QuestionPathChange,
  QuestionPathChangeId,
  QuestionPathCount,
  QuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { WorkItemCount } from '@inzpro/domain/modules/work-items/work-item'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { WrittenClassification } from '~backend/modules/learning-content/public.js'

import {
  QuestionPathAssignment,
  RevisionReference,
  revisionSummaryFields,
  revisionVerificationFields,
} from './CatalogueModel.js'
import type { ExamReportCounts } from './ExamReportPolicy.js'

export const WrittenQuestionSummary = Schema.Struct({
  snippet: Schema.optional(Schema.String),
  approximate: Schema.optional(Schema.Boolean),
  questionId: WrittenQuestionId,
  documentAbbreviation: Schema.NonEmptyString,
  body: Schema.NonEmptyString,
  state: QuestionState,
  draftState: QuestionDraftState,
  pathCount: QuestionPathCount,
  openWorkItemCount: WorkItemCount,
  updatedAt: DateTimeUtc,
})

export type WrittenQuestionSummary = typeof WrittenQuestionSummary.Type

export const WrittenQuestionHead = Schema.Struct({
  documentId: ReferenceDocumentId,
  documentAbbreviation: Schema.NonEmptyString,
  documentTitle: Schema.NonEmptyString,
  state: QuestionState,
  publishedRevisionId: Schema.OptionFromNullOr(QuestionRevisionId),
  draftRevisionId: Schema.OptionFromNullOr(QuestionRevisionId),
  draftVersion: Schema.OptionFromNullOr(QuestionDraftVersion),
})

export type WrittenQuestionHead = typeof WrittenQuestionHead.Type

export type WrittenQuestionDetails = WrittenQuestionHead & {
  readonly questionId: WrittenQuestionId
  readonly examReports: ExamReportCounts
  readonly paths: ReadonlyArray<QuestionPathAssignment>
}

export const WrittenRevisionSummary = Schema.Struct({
  revisionId: QuestionRevisionId,
  ...revisionSummaryFields,
})

export type WrittenRevisionSummary = typeof WrittenRevisionSummary.Type

export const WrittenRevisionAnswer = Schema.Struct({
  id: QuestionAnswerId,
  text: Schema.NonEmptyString,
  isCorrect: Schema.Boolean,
  selectionCount: LearnerAnswerCount,
})

export type WrittenRevisionAnswer = typeof WrittenRevisionAnswer.Type

export const WrittenRevisionHead = Schema.Struct({
  ...WrittenRevisionSummary.fields,
  version: QuestionDraftVersion,
  body: Schema.NonEmptyString,
  explanation: AnyRichContent,
  classification: Schema.OptionFromNullOr(WrittenClassification),
  ...revisionVerificationFields,
  answerCount: LearnerAnswerCount,
  correctCount: LearnerAnswerCount,
})

export type WrittenRevisionHead = typeof WrittenRevisionHead.Type

export type WrittenRevision = WrittenRevisionHead & {
  readonly answers: ReadonlyArray<WrittenRevisionAnswer>
  readonly references: ReadonlyArray<RevisionReference>
}

export const WrittenPathChangeEntry = Schema.Struct({
  id: QuestionPathChangeId,
  pathName: Schema.NonEmptyString,
  change: QuestionPathChange,
  actorName: Schema.OptionFromNullOr(Schema.String),
  changedAt: DateTimeUtc,
})

export type WrittenPathChangeEntry = typeof WrittenPathChangeEntry.Type
