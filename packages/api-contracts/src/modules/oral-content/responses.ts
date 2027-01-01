import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  OralCategoryPosition,
  OralQuestionId,
  OralRegionalLinkId,
  OralRevisionId,
  OralStructureChangeKind,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  LearnerAnswerCount,
  QuestionDraftState,
  QuestionDraftVersion,
  QuestionPathChangeId,
  QuestionPathCount,
  QuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemCount } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { DraftReview } from '~api-contracts/modules/content-catalogue/responses.js'
import { ExamReportSummary } from '~api-contracts/modules/content-catalogue/responses.js'
import {
  ContentPath,
  QuestionPathAssignment,
  RevisionReference,
  RevisionVerification,
  revisionSummaryFields,
} from '~api-contracts/modules/content-catalogue/responses.js'
import { OralClassification } from '~api-contracts/modules/learning-content/requests.js'
import { ResolvedRichContent } from '~api-contracts/modules/learning-content/responses.js'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const OralCatalogueCategory = Schema.Struct({
  id: OralQuestionCategoryId,
  name: Schema.NonEmptyString,
})

export const OralCategoriesResponse = OffsetPaginatedResponse(
  Schema.Struct({
    ...OralCatalogueCategory.fields,
    paths: Schema.Array(ContentPath),
  }),
)

export const OralChamberChoice = Schema.Struct({
  id: DistrictChamberId,
  name: Schema.NonEmptyString,
})

export const OralChambersResponse = OffsetPaginatedResponse(OralChamberChoice)

export const OralQuestionSummary = Schema.Struct({
  snippet: Schema.optional(Schema.String),
  approximate: Schema.optional(Schema.Boolean),
  questionId: OralQuestionId,
  categoryName: Schema.NonEmptyString,
  position: OralCategoryPosition,
  previousQuestionId: Schema.NullOr(OralQuestionId),
  nextQuestionId: Schema.NullOr(OralQuestionId),
  body: Schema.String,
  state: QuestionState,
  draftState: QuestionDraftState,
  pathCount: QuestionPathCount,
  openWorkItemCount: WorkItemCount,
  updatedAt: UtcIsoDateTime,
})

export type OralQuestionSummary = typeof OralQuestionSummary.Type

export const OralQuestionCatalogueResponse = OffsetPaginatedResponse(OralQuestionSummary)

export const OralQuestionDetails = Schema.Struct({
  examReports: ExamReportSummary,
  questionId: OralQuestionId,
  category: OralCatalogueCategory,
  position: OralCategoryPosition,
  state: QuestionState,
  publishedRevisionId: Schema.NullOr(OralRevisionId),
  draft: Schema.NullOr(
    Schema.Struct({ revisionId: OralRevisionId, version: QuestionDraftVersion }),
  ),
  paths: Schema.Array(QuestionPathAssignment),
  knowledgeChecksToReapprove: LearnerAnswerCount,
})

export type OralQuestionDetails = typeof OralQuestionDetails.Type

export const OralRevisionSummary = Schema.Struct({
  revisionId: OralRevisionId,
  ...revisionSummaryFields,
})

export type OralRevisionSummary = typeof OralRevisionSummary.Type

export const OralRevisionsResponse = OffsetPaginatedResponse(OralRevisionSummary)

export const OralRevision = Schema.Struct({
  ...OralRevisionSummary.fields,
  version: QuestionDraftVersion,
  body: ResolvedRichContent,
  classification: Schema.NullOr(OralClassification),
  expansion: Schema.NullOr(ResolvedRichContent),
  answer: ResolvedRichContent,
  withdrawalReason: Schema.NullOr(Schema.String),
  references: Schema.Array(RevisionReference),
  review: Schema.optionalKey(Schema.NullOr(DraftReview)),
  blocker: Schema.optionalKey(Schema.NullOr(Schema.String)),
  verification: Schema.NullOr(RevisionVerification),
  hardCount: LearnerAnswerCount,
  mediumCount: LearnerAnswerCount,
  easyCount: LearnerAnswerCount,
})

export type OralRevision = typeof OralRevision.Type

export const OralStructureChange = Schema.Struct({
  id: QuestionPathChangeId,
  kind: OralStructureChangeKind,
  label: Schema.NullOr(Schema.String),
  previousPosition: Schema.NullOr(OralCategoryPosition),
  position: Schema.NullOr(OralCategoryPosition),
  actorName: Schema.NullOr(Schema.String),
  changedAt: UtcIsoDateTime,
})

export type OralStructureChange = typeof OralStructureChange.Type

export const OralStructureChangesResponse = OffsetPaginatedResponse(OralStructureChange)

export const OralRegionalLink = Schema.Struct({
  id: OralRegionalLinkId,
  districtChamberId: DistrictChamberId,
  chamberName: Schema.NonEmptyString,
  recalledSetId: Schema.NullOr(RecalledQuestionSetId),
  sourceKind: Schema.NullOr(Schema.Literals(['recollection', 'official'])),
})

export type OralRegionalLink = typeof OralRegionalLink.Type

export const OralRegionalLinksResponse = OffsetPaginatedResponse(OralRegionalLink)

export const OralDraftRef = Schema.Struct({
  questionId: OralQuestionId,
  revisionId: OralRevisionId,
  version: QuestionDraftVersion,
})

export type OralDraftRef = typeof OralDraftRef.Type
