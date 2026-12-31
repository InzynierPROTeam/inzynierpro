import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  DocumentEditionId,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ImageStatus } from '@inzpro/domain/modules/learning-content/image-request'
import {
  KnowledgeCheckFormat,
  OralKnowledgeCheckId,
  OralKnowledgeCheckOptionId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import {
  OralCategoryPosition,
  OralQuestionId,
  OralRegionalLinkId,
  OralRevisionId,
  OralStructureChangeKind,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  OralCategoryKind,
  OralSubcategoryId,
  OralQuestionCategoryId,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  QuestionAnswerText,
  QuestionBodyText,
  QuestionDraftVersion,
  QuestionOrigin,
  QuestionPathChange,
  QuestionPathChangeId,
  VerificationReasoning,
  WithdrawalReason,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  QuestionReferenceKind,
  QuestionReferencePosition,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { AnyRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { DraftReview } from '~backend/modules/learning-content/domain/DraftReview.js'
import { ImageProposal } from '~backend/modules/learning-content/domain/ImageRequest.js'
import {
  WrittenClassification,
  OralClassification,
} from '~backend/modules/learning-content/domain/QuestionDraft.js'
import { jsonColumn, nullableJsonColumn } from '~backend/runtime/database/JsonColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

class QuestionReferencesRow extends Model.Class<QuestionReferencesRow>(
  'backend/database/QuestionReferencesRow',
)({
  id: Model.GeneratedByDb(Uuid),
  writtenRevisionId: Model.FieldOption(QuestionRevisionId),
  oralRevisionId: Model.FieldOption(OralRevisionId),
  position: QuestionReferencePosition,
  documentId: ReferenceDocumentId,
  address: Model.FieldOption(DocumentSectionAddress),
  pdfPage: Model.FieldOption(DocumentPageNumber),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
  verifiedEditionId: Model.FieldOption(DocumentEditionId),
  verificationReasoning: Model.FieldOption(VerificationReasoning),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ContentProposalsRow extends Model.Class<ContentProposalsRow>(
  'backend/database/ContentProposalsRow',
)({
  id: Model.GeneratedByDb(Uuid),
  writtenRevisionId: Model.FieldOption(QuestionRevisionId),
  oralRevisionId: Model.FieldOption(OralRevisionId),
  checkRevisionId: Model.FieldOption(OralKnowledgeCheckRevisionId),
  authorId: Model.FieldOption(UserId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  guidelinesVersions: jsonColumn(
    Schema.NonEmptyArray(Schema.Struct({ kind: GuidelinesKind, version: GuidelinesVersionNumber })),
  ),
  itemId: WorkItemId,
  basisRevisionId: Model.FieldOption(Uuid),
  currentBasisRevisionId: Model.FieldOption(Uuid),
  flagged: Schema.Boolean,
  clearedAt: Model.FieldOption(DateTimeUtc),
  clearedBy: Model.FieldOption(UserId),
}) {}

class ContentProposalSourcesRow extends Model.Class<ContentProposalSourcesRow>(
  'backend/database/ContentProposalSourcesRow',
)({
  proposalId: Uuid,
  position: Schema.Int,
  documentId: ReferenceDocumentId,
  editionId: DocumentEditionId,
  currentEditionId: DocumentEditionId,
  address: DocumentSectionAddress,
  changed: Schema.Boolean,
}) {}

class WrittenQuestionsRow extends Model.Class<WrittenQuestionsRow>(
  'backend/database/WrittenQuestionsRow',
)({
  id: WrittenQuestionId,
  documentId: ReferenceDocumentId,
  currentRevisionId: Model.FieldOption(QuestionRevisionId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QuestionRevisionsRow extends Model.Class<QuestionRevisionsRow>(
  'backend/database/QuestionRevisionsRow',
)({
  id: QuestionRevisionId,
  questionId: WrittenQuestionId,
  body: QuestionBodyText,
  classification: nullableJsonColumn(WrittenClassification),
  explanation: jsonColumn(RichContent),
  publishedAt: Model.FieldOption(DateTimeUtc),
  withdrawnAt: Model.FieldOption(DateTimeUtc),
  withdrawalReason: Model.FieldOption(WithdrawalReason),
  changeKind: Model.FieldOption(RecordedChangeKind),
  substantiveRevisionId: Model.FieldOption(QuestionRevisionId),
  draftVersion: QuestionDraftVersion,
  authorId: Model.FieldOption(UserId),
  origin: QuestionOrigin,
  reviewHistory: jsonColumn(Schema.Array(Schema.JsonObject)),
  reviewBlocker: Model.FieldOption(Schema.String),
  review: nullableJsonColumn(DraftReview),
  reviewedBy: Model.FieldOption(UserId),
  claimedBy: Model.FieldOption(UserId),
  claimClient: Model.FieldOption(Schema.String),
  claimUntil: Model.FieldOption(DateTimeUtc),
  verifiedAt: Model.FieldOption(DateTimeUtc),
  verifiedBy: Model.FieldOption(UserId),
  verificationReasoning: Model.FieldOption(VerificationReasoning),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QuestionAnswersRow extends Model.Class<QuestionAnswersRow>(
  'backend/database/QuestionAnswersRow',
)({
  id: QuestionAnswerId,
  questionRevisionId: QuestionRevisionId,
  text: QuestionAnswerText,
  isCorrect: Schema.Boolean,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenQuestionPathChangesRow extends Model.Class<WrittenQuestionPathChangesRow>(
  'backend/database/WrittenQuestionPathChangesRow',
)({
  id: Model.GeneratedByDb(QuestionPathChangeId),
  questionId: WrittenQuestionId,
  qualificationPathId: QualificationPathId,
  actorId: Model.FieldOption(UserId),
  change: QuestionPathChange,
  changedAt: DateTimeUtc,
}) {}

class PathQuestionsRow extends Model.Class<PathQuestionsRow>('backend/database/PathQuestionsRow')({
  qualificationPathId: QualificationPathId,
  documentId: ReferenceDocumentId,
  questionId: WrittenQuestionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralQuestionCategoriesRow extends Model.Class<OralQuestionCategoriesRow>(
  'backend/database/OralQuestionCategoriesRow',
)({
  id: OralQuestionCategoryId,
  kind: OralCategoryKind,
  documentId: Model.FieldOption(ReferenceDocumentId),
  name: Schema.String,
  description: Model.FieldOption(Schema.String),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class PathOralCategoriesRow extends Model.Class<PathOralCategoriesRow>(
  'backend/database/PathOralCategoriesRow',
)({
  qualificationPathId: QualificationPathId,
  categoryId: OralQuestionCategoryId,
  position: PathOralCategoryPosition,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralSubcategoriesRow extends Model.Class<OralSubcategoriesRow>(
  'backend/database/OralSubcategoriesRow',
)({
  id: Model.GeneratedByDb(OralSubcategoryId),
  categoryId: OralQuestionCategoryId,
  name: Schema.NonEmptyString,
  position: PathOralCategoryPosition,
}) {}

export const oralSubcategories = Table.make('oral_subcategories', OralSubcategoriesRow)

class OralQuestionsRow extends Model.Class<OralQuestionsRow>('backend/database/OralQuestionsRow')({
  id: OralQuestionId,
  categoryId: OralQuestionCategoryId,
  subcategoryId: Model.FieldOption(OralSubcategoryId),
  categoryPosition: OralCategoryPosition,
  currentRevisionId: Model.FieldOption(OralRevisionId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class PathOralQuestionsRow extends Model.Class<PathOralQuestionsRow>(
  'backend/database/PathOralQuestionsRow',
)({
  qualificationPathId: QualificationPathId,
  categoryId: OralQuestionCategoryId,
  questionId: OralQuestionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralRevisionsRow extends Model.Class<OralRevisionsRow>('backend/database/OralRevisionsRow')({
  id: OralRevisionId,
  questionId: OralQuestionId,
  body: jsonColumn(RichContent),
  bodyText: Schema.String,
  classification: nullableJsonColumn(OralClassification),
  expansion: nullableJsonColumn(RichContent),
  answer: jsonColumn(RichContent),
  publishedAt: Model.FieldOption(DateTimeUtc),
  withdrawnAt: Model.FieldOption(DateTimeUtc),
  withdrawalReason: Model.FieldOption(WithdrawalReason),
  changeKind: Model.FieldOption(RecordedChangeKind),
  substantiveRevisionId: OralRevisionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
  draftVersion: QuestionDraftVersion,
  authorId: Model.FieldOption(UserId),
  origin: QuestionOrigin,
  reviewHistory: jsonColumn(Schema.Array(Schema.JsonObject)),
  reviewBlocker: Model.FieldOption(Schema.String),
  review: nullableJsonColumn(DraftReview),
  reviewedBy: Model.FieldOption(UserId),
  claimedBy: Model.FieldOption(UserId),
  claimClient: Model.FieldOption(Schema.String),
  claimUntil: Model.FieldOption(DateTimeUtc),
  verifiedAt: Model.FieldOption(DateTimeUtc),
  verifiedBy: Model.FieldOption(UserId),
  verificationReasoning: Model.FieldOption(VerificationReasoning),
}) {}

class OralQuestionStructureChangesRow extends Model.Class<OralQuestionStructureChangesRow>(
  'backend/database/OralQuestionStructureChangesRow',
)({
  id: Model.GeneratedByDb(Uuid),
  questionId: OralQuestionId,
  actorId: Model.FieldOption(UserId),
  changedAt: DateTimeUtc,
  kind: OralStructureChangeKind,
  label: Model.FieldOption(Schema.String),
  previousPosition: Model.FieldOption(Schema.Int),
  position: Model.FieldOption(Schema.Int),
}) {}

class OralQuestionRegionalLinksRow extends Model.Class<OralQuestionRegionalLinksRow>(
  'backend/database/OralQuestionRegionalLinksRow',
)({
  id: Model.GeneratedByDb(OralRegionalLinkId),
  questionId: OralQuestionId,
  districtChamberId: DistrictChamberId,
  sourceKind: Model.FieldOption(RegionalSourceKind),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  examSessionId: Model.FieldOption(ExamSessionId),
  recalledQuestionSetId: Model.FieldOption(RecalledQuestionSetId),
}) {}

class OralKnowledgeChecksRow extends Model.Class<OralKnowledgeChecksRow>(
  'backend/database/OralKnowledgeChecksRow',
)({
  id: OralKnowledgeCheckId,
  questionId: OralQuestionId,
  currentRevisionId: Model.FieldOption(OralKnowledgeCheckRevisionId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralKnowledgeCheckRevisionsRow extends Model.Class<OralKnowledgeCheckRevisionsRow>(
  'backend/database/OralKnowledgeCheckRevisionsRow',
)({
  id: OralKnowledgeCheckRevisionId,
  knowledgeCheckId: OralKnowledgeCheckId,
  questionId: OralQuestionId,
  oralRevisionId: OralRevisionId,
  format: KnowledgeCheckFormat,
  prompt: Schema.String,
  explanation: jsonColumn(RichContent),
  publishedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
  draftVersion: QuestionDraftVersion,
  authorId: Model.FieldOption(UserId),
  origin: QuestionOrigin,
  withdrawnAt: Model.FieldOption(DateTimeUtc),
  withdrawalReason: Model.FieldOption(WithdrawalReason),
}) {}

class OralKnowledgeCheckOptionsRow extends Model.Class<OralKnowledgeCheckOptionsRow>(
  'backend/database/OralKnowledgeCheckOptionsRow',
)({
  id: OralKnowledgeCheckOptionId,
  knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId,
  optionPosition: Schema.Int,
  text: Schema.String,
  isCorrect: Schema.Boolean,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class EditorialRevisionsRow extends Model.Class<EditorialRevisionsRow>(
  'backend/database/EditorialRevisionsRow',
)({
  type: QuestionContentRevisionKind,
  questionId: Uuid,
  revisionId: Uuid,
  current: Schema.Boolean,
  questionText: Schema.String,
  oralBody: Schema.OptionFromNullOr(AnyRichContent),
  solution: AnyRichContent,
}) {}

class QuestionRevisionContentsRow extends Model.Class<QuestionRevisionContentsRow>(
  'backend/database/QuestionRevisionContentsRow',
)({
  type: QuestionContentRevisionKind,
  questionId: Uuid,
  revisionId: Uuid,
  substantiveRevisionId: Uuid,
  text: Schema.String,
  body: Schema.OptionFromNullOr(AnyRichContent),
  solution: AnyRichContent,
  withdrawnAt: Schema.OptionFromNullOr(DateTimeUtc),
  withdrawalReason: Schema.OptionFromNullOr(WithdrawalReason),
}) {}

class AvailableWrittenQuestionsRow extends Model.Class<AvailableWrittenQuestionsRow>(
  'backend/database/AvailableWrittenQuestionsRow',
)({
  qualificationPathId: QualificationPathId,
  questionId: WrittenQuestionId,
  documentId: ReferenceDocumentId,
  revisionId: QuestionRevisionId,
  substantiveRevisionId: QuestionRevisionId,
}) {}

class AvailableOralQuestionsRow extends Model.Class<AvailableOralQuestionsRow>(
  'backend/database/AvailableOralQuestionsRow',
)({
  qualificationPathId: QualificationPathId,
  questionId: OralQuestionId,
  categoryId: OralQuestionCategoryId,
  categoryPosition: OralCategoryPosition,
  revisionId: OralRevisionId,
  substantiveRevisionId: OralRevisionId,
}) {}

class AvailableKnowledgeChecksRow extends Model.Class<AvailableKnowledgeChecksRow>(
  'backend/database/AvailableKnowledgeChecksRow',
)({
  qualificationPathId: QualificationPathId,
  questionId: OralQuestionId,
  knowledgeCheckId: OralKnowledgeCheckId,
  revisionId: OralKnowledgeCheckRevisionId,
}) {}

export const questionReferences = Table.make('question_references', QuestionReferencesRow)

export const contentProposals = Table.make('content_proposals', ContentProposalsRow)

export const contentProposalSources = Table.make(
  'content_proposal_sources',
  ContentProposalSourcesRow,
)

export const writtenQuestions = Table.make('written_questions', WrittenQuestionsRow)

export const questionRevisions = Table.make('question_revisions', QuestionRevisionsRow)

export const questionAnswers = Table.make('question_answers', QuestionAnswersRow)

export const writtenQuestionPathChanges = Table.make(
  'written_question_path_changes',
  WrittenQuestionPathChangesRow,
)

export const pathQuestions = Table.make('path_questions', PathQuestionsRow)

export const oralQuestionCategories = Table.make(
  'oral_question_categories',
  OralQuestionCategoriesRow,
)

export const pathOralCategories = Table.make('path_oral_categories', PathOralCategoriesRow)

export const oralQuestions = Table.make('oral_questions', OralQuestionsRow)

export const pathOralQuestions = Table.make('path_oral_questions', PathOralQuestionsRow)

export const oralRevisions = Table.make('oral_revisions', OralRevisionsRow)

export const oralQuestionStructureChanges = Table.make(
  'oral_question_structure_changes',
  OralQuestionStructureChangesRow,
)

export const oralQuestionRegionalLinks = Table.make(
  'oral_question_regional_links',
  OralQuestionRegionalLinksRow,
)

export const oralKnowledgeChecks = Table.make('oral_knowledge_checks', OralKnowledgeChecksRow)

export const oralKnowledgeCheckRevisions = Table.make(
  'oral_knowledge_check_revisions',
  OralKnowledgeCheckRevisionsRow,
)

export const oralKnowledgeCheckOptions = Table.make(
  'oral_knowledge_check_options',
  OralKnowledgeCheckOptionsRow,
)

export const editorialRevisions = Table.make('editorial_revisions', EditorialRevisionsRow)

export const questionRevisionContents = Table.make(
  'question_revision_contents',
  QuestionRevisionContentsRow,
)

export const availableWrittenQuestions = Table.make(
  'available_written_questions',
  AvailableWrittenQuestionsRow,
)

export const availableOralQuestions = Table.make(
  'available_oral_questions',
  AvailableOralQuestionsRow,
)

export const availableKnowledgeChecks = Table.make(
  'available_knowledge_checks',
  AvailableKnowledgeChecksRow,
)

class ImageRequestsRow extends Model.Class<ImageRequestsRow>('backend/database/ImageRequestsRow')({
  id: Model.GeneratedByDb(Uuid),
  proposal: jsonColumn(ImageProposal),
  status: Model.GeneratedByDb(ImageStatus),
  requestedBy: Model.FieldOption(UserId),
  requestClient: Model.FieldOption(Schema.String),
  decidedBy: Model.FieldOption(UserId),
  decisionClient: Model.FieldOption(Schema.String),
  decisionReason: Model.FieldOption(Schema.String),
  assetId: Model.FieldOption(Uuid),
  draftId: Model.FieldOption(Uuid),
}) {}

export const imageRequests = Table.make('image_requests', ImageRequestsRow)

class ImageRequestHistoryRow extends Model.Class<ImageRequestHistoryRow>(
  'backend/database/ImageRequestHistoryRow',
)({
  id: Model.GeneratedByDb(Uuid),
  requestId: Uuid,
  status: ImageStatus,
  actorId: Model.FieldOption(UserId),
  clientId: Model.FieldOption(Schema.String),
  reason: Model.FieldOption(Schema.String),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const imageRequestHistory = Table.make('image_request_history', ImageRequestHistoryRow)
