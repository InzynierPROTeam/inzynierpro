import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  LearnerAnswerCount,
  QuestionPathCount,
  QuestionDraftVersion,
  QuestionOrigin,
  QuestionPathChange,
  QuestionPathChangeId,
  QuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import {
  WorkItemCount,
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { ResolvedRichContent } from '~api-contracts/modules/learning-content/responses.js'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const WrittenQuestionSummary = Schema.Struct({
  questionId: WrittenQuestionId,
  documentAbbreviation: Schema.NonEmptyString,
  body: Schema.NonEmptyString,
  state: QuestionState,
  hasDraft: Schema.Boolean,
  pathCount: QuestionPathCount,
  openWorkItemCount: WorkItemCount,
  updatedAt: UtcIsoDateTime,
})

export type WrittenQuestionSummary = typeof WrittenQuestionSummary.Type

export const WrittenQuestionCatalogueResponse = OffsetPaginatedResponse(WrittenQuestionSummary)

export type WrittenQuestionCatalogueResponse = typeof WrittenQuestionCatalogueResponse.Type

export const ContentPath = Schema.Struct({
  id: QualificationPathId,
  name: Schema.NonEmptyString,
  specialization: Schema.Struct({
    code: SpecializationCode,
    name: Schema.NonEmptyString,
    description: Schema.NullOr(Schema.NonEmptyString),
  }),
  kind: Schema.Struct({ code: QualificationKindCode, name: Schema.NonEmptyString }),
  scope: Schema.Struct({ code: QualificationScopeCode, name: Schema.NonEmptyString }),
})

export type ContentPath = typeof ContentPath.Type

export const ContentPathsResponse = OffsetPaginatedResponse(ContentPath)

export type ContentPathsResponse = typeof ContentPathsResponse.Type

export const ContentDocument = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  paths: Schema.Array(ContentPath),
})

export type ContentDocument = typeof ContentDocument.Type

export const ContentDocumentsResponse = OffsetPaginatedResponse(ContentDocument)

export type ContentDocumentsResponse = typeof ContentDocumentsResponse.Type

export const QuestionPathAssignment = Schema.Struct({
  ...ContentPath.fields,
  assigned: Schema.Boolean,
})

export type QuestionPathAssignment = typeof QuestionPathAssignment.Type

export const CatalogueDraft = Schema.Struct({
  revisionId: QuestionRevisionId,
  version: QuestionDraftVersion,
})

export type CatalogueDraft = typeof CatalogueDraft.Type

export const WrittenQuestionDetails = Schema.Struct({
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

const revisionSummaryFields = {
  revisionId: QuestionRevisionId,
  changeKind: Schema.NullOr(RecordedChangeKind),
  origin: QuestionOrigin,
  authorName: Schema.NullOr(Schema.String),
  createdAt: UtcIsoDateTime,
  publishedAt: Schema.NullOr(UtcIsoDateTime),
  withdrawnAt: Schema.NullOr(UtcIsoDateTime),
  isCurrent: Schema.Boolean,
}

export const WrittenRevisionSummary = Schema.Struct(revisionSummaryFields)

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
  ...revisionSummaryFields,
  version: QuestionDraftVersion,
  body: Schema.NonEmptyString,
  answers: Schema.Array(WrittenRevisionAnswer),
  explanation: ResolvedRichContent,
  withdrawalReason: Schema.NullOr(Schema.String),
  answerCount: LearnerAnswerCount,
  correctCount: LearnerAnswerCount,
})

export type WrittenRevision = typeof WrittenRevision.Type

export const QuestionPathChangeEntry = Schema.Struct({
  id: QuestionPathChangeId,
  pathName: Schema.NonEmptyString,
  change: QuestionPathChange,
  actorName: Schema.NullOr(Schema.String),
  changedAt: UtcIsoDateTime,
})

export type QuestionPathChangeEntry = typeof QuestionPathChangeEntry.Type

export const QuestionPathChangesResponse = OffsetPaginatedResponse(QuestionPathChangeEntry)

export type QuestionPathChangesResponse = typeof QuestionPathChangesResponse.Type

export const QuestionWorkItem = Schema.Struct({
  id: WorkItemId,
  kind: WorkKind,
  title: Schema.NullOr(Schema.String),
  status: WorkStatus,
  priority: WorkPriority,
  createdAt: UtcIsoDateTime,
})

export type QuestionWorkItem = typeof QuestionWorkItem.Type

export const QuestionWorkItemsResponse = OffsetPaginatedResponse(QuestionWorkItem)

export type QuestionWorkItemsResponse = typeof QuestionWorkItemsResponse.Type
