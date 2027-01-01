import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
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
import { Schema } from 'effect'
import { DraftReview } from '~api-contracts/modules/content-catalogue/responses.js'
import { ExamReportSummary } from '~api-contracts/modules/content-catalogue/responses.js'
import {
  QuestionPathAssignment,
  RevisionReference,
  RevisionVerification,
  revisionSummaryFields,
} from '~api-contracts/modules/content-catalogue/responses.js'
import { WrittenClassification } from '~api-contracts/modules/learning-content/requests.js'
import { ResolvedRichContent } from '~api-contracts/modules/learning-content/responses.js'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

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
  updatedAt: UtcIsoDateTime,
})

export type WrittenQuestionSummary = typeof WrittenQuestionSummary.Type

export const WrittenQuestionCatalogueResponse = OffsetPaginatedResponse(WrittenQuestionSummary)

export type WrittenQuestionCatalogueResponse = typeof WrittenQuestionCatalogueResponse.Type

export const CatalogueDraft = Schema.Struct({
  revisionId: QuestionRevisionId,
  version: QuestionDraftVersion,
})

export type CatalogueDraft = typeof CatalogueDraft.Type

export const WrittenQuestionDetails = Schema.Struct({
  examReports: ExamReportSummary,
  questionId: WrittenQuestionId,
  document: Schema.Struct({
    id: ReferenceDocumentId,
    abbreviation: Schema.NonEmptyString,
    title: Schema.NonEmptyString,
  }),
  state: QuestionState,
  publishedRevisionId: Schema.NullOr(QuestionRevisionId),
  draft: Schema.NullOr(CatalogueDraft),
  paths: Schema.Array(QuestionPathAssignment),
})

export type WrittenQuestionDetails = typeof WrittenQuestionDetails.Type

export const WrittenRevisionSummary = Schema.Struct({
  revisionId: QuestionRevisionId,
  ...revisionSummaryFields,
})

export type WrittenRevisionSummary = typeof WrittenRevisionSummary.Type

export const WrittenRevisionsResponse = OffsetPaginatedResponse(WrittenRevisionSummary)

export type WrittenRevisionsResponse = typeof WrittenRevisionsResponse.Type

export const WrittenRevisionAnswer = Schema.Struct({
  id: QuestionAnswerId,
  text: Schema.NonEmptyString,
  isCorrect: Schema.Boolean,
  selectionCount: LearnerAnswerCount,
})

export type WrittenRevisionAnswer = typeof WrittenRevisionAnswer.Type

export const WrittenRevision = Schema.Struct({
  ...WrittenRevisionSummary.fields,
  version: QuestionDraftVersion,
  body: Schema.NonEmptyString,
  answers: Schema.Array(WrittenRevisionAnswer),
  classification: Schema.NullOr(WrittenClassification),
  explanation: ResolvedRichContent,
  withdrawalReason: Schema.NullOr(Schema.String),
  references: Schema.Array(RevisionReference),
  review: Schema.optionalKey(Schema.NullOr(DraftReview)),
  blocker: Schema.optionalKey(Schema.NullOr(Schema.String)),
  verification: Schema.NullOr(RevisionVerification),
  answerCount: LearnerAnswerCount,
  correctCount: LearnerAnswerCount,
})

export type WrittenRevision = typeof WrittenRevision.Type

export const WrittenPathChangeEntry = Schema.Struct({
  id: QuestionPathChangeId,
  pathName: Schema.NonEmptyString,
  change: QuestionPathChange,
  actorName: Schema.NullOr(Schema.String),
  changedAt: UtcIsoDateTime,
})

export type WrittenPathChangeEntry = typeof WrittenPathChangeEntry.Type

export const WrittenPathChangesResponse = OffsetPaginatedResponse(WrittenPathChangeEntry)

export type WrittenPathChangesResponse = typeof WrittenPathChangesResponse.Type

export const WrittenDraftRef = Schema.Struct({
  questionId: WrittenQuestionId,
  revisionId: QuestionRevisionId,
  version: QuestionDraftVersion,
})

export type WrittenDraftRef = typeof WrittenDraftRef.Type
