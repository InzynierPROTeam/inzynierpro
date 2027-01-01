import { DateTimeUtc } from '@inzpro/domain/common/date-time'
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
import { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemCount } from '@inzpro/domain/modules/work-items/work-item'
import { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { OralClassification } from '~backend/modules/learning-content/public.js'

import {
  ContentPath,
  QuestionPathAssignment,
  RevisionReference,
  revisionSummaryFields,
  revisionVerificationFields,
} from './CatalogueModel.js'
import type { ExamReportCounts } from './ExamReportPolicy.js'

export const OralCatalogueCategory = Schema.Struct({
  id: OralQuestionCategoryId,
  name: Schema.NonEmptyString,
})

export const OralChamber = Schema.Struct({
  id: DistrictChamberId,
  name: Schema.NonEmptyString,
})

export type OralChamber = typeof OralChamber.Type

export type OralCategory = typeof OralCatalogueCategory.Type & {
  readonly paths: ReadonlyArray<ContentPath>
}

export const OralRegionalLink = Schema.Struct({
  id: OralRegionalLinkId,
  districtChamberId: DistrictChamberId,
  chamberName: Schema.NonEmptyString,
  recalledSetId: Schema.OptionFromNullOr(RecalledQuestionSetId),
  sourceKind: Schema.OptionFromNullOr(RegionalSourceKind),
})

export type OralRegionalLink = typeof OralRegionalLink.Type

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
  updatedAt: DateTimeUtc,
})

export type OralQuestionSummary = typeof OralQuestionSummary.Type

export const OralQuestionHead = Schema.Struct({
  categoryId: OralQuestionCategoryId,
  categoryName: Schema.NonEmptyString,
  position: OralCategoryPosition,
  state: QuestionState,
  publishedRevisionId: Schema.OptionFromNullOr(OralRevisionId),
  draftRevisionId: Schema.OptionFromNullOr(OralRevisionId),
  draftVersion: Schema.OptionFromNullOr(QuestionDraftVersion),
  knowledgeChecksToReapprove: LearnerAnswerCount,
})

export type OralQuestionDetails = typeof OralQuestionHead.Type & {
  readonly questionId: OralQuestionId
  readonly examReports: ExamReportCounts
  readonly paths: ReadonlyArray<QuestionPathAssignment>
}

export const OralRevisionSummary = Schema.Struct({
  revisionId: OralRevisionId,
  ...revisionSummaryFields,
})

export type OralRevisionSummary = typeof OralRevisionSummary.Type

export const OralRevisionHead = Schema.Struct({
  ...OralRevisionSummary.fields,
  version: QuestionDraftVersion,
  body: AnyRichContent,
  answer: AnyRichContent,
  classification: Schema.OptionFromNullOr(OralClassification),
  expansion: Schema.OptionFromNullOr(AnyRichContent),
  ...revisionVerificationFields,
  hardCount: LearnerAnswerCount,
  mediumCount: LearnerAnswerCount,
  easyCount: LearnerAnswerCount,
})

export type OralRevision = typeof OralRevisionHead.Type & {
  readonly references: ReadonlyArray<RevisionReference>
}

export const OralStructureChange = Schema.Struct({
  id: QuestionPathChangeId,
  kind: OralStructureChangeKind,
  label: Schema.OptionFromNullOr(Schema.String),
  previousPosition: Schema.OptionFromNullOr(OralCategoryPosition),
  position: Schema.OptionFromNullOr(OralCategoryPosition),
  actorName: Schema.OptionFromNullOr(Schema.String),
  changedAt: DateTimeUtc,
})

export type OralStructureChange = typeof OralStructureChange.Type
