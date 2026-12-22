import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { Uuid } from '@inzpro/domain/common/id'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  ByteSize,
  ContentAssetId,
  ContentAssetMediaType,
  ImageDimension,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  ContentAvailability,
  DocumentEditionId,
  DocumentPageCount,
  DocumentPageNumber,
  EditionTextKind,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { DocumentSectionStatus } from '@inzpro/domain/modules/learning-content/document-section-status'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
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
import {
  PathDocumentPosition,
  ReferenceDocumentCode,
  ReferenceDocumentId,
  ReferenceDocumentKind,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { AnyRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { jsonColumn, nullableJsonColumn } from '~backend/database/JsonColumn.js'
import * as Table from '~backend/database/Table.js'
import { EliAmendments } from '~backend/modules/learning-content/domain/EliBuildModel.js'
import { EliBuildReport } from '~backend/modules/learning-content/domain/EliBuildModel.js'

class ContentAssetsRow extends Model.Class<ContentAssetsRow>('api/database/ContentAssetsRow')({
  id: ContentAssetId,
  storageKey: Schema.NonEmptyString,
  mediaType: ContentAssetMediaType,
  width: Model.FieldOption(ImageDimension),
  height: Model.FieldOption(ImageDimension),
  sizeBytes: ByteSize,
  pageCount: Model.FieldOption(DocumentPageCount),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ContentUploadsRow extends Model.Class<ContentUploadsRow>('api/database/ContentUploadsRow')({
  mediaType: ContentAssetMediaType,
  id: ContentAssetId,
  createdAt: DateTimeUtc,
}) {}

class ReferenceDocumentsRow extends Model.Class<ReferenceDocumentsRow>(
  'api/database/ReferenceDocumentsRow',
)({
  id: ReferenceDocumentId,
  kind: ReferenceDocumentKind,
  code: ReferenceDocumentCode,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  description: Model.FieldOption(Schema.NonEmptyString),
  eliIdentifier: Model.FieldOption(Schema.NonEmptyString),
  currentEditionId: Model.FieldOption(DocumentEditionId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class DocumentEditionsRow extends Model.Class<DocumentEditionsRow>(
  'api/database/DocumentEditionsRow',
)({
  id: DocumentEditionId,
  documentId: ReferenceDocumentId,
  label: Schema.NonEmptyString,
  textKind: EditionTextKind,
  baseText: Model.FieldOption(Schema.NonEmptyString),
  amendingProvisions: jsonColumn(Schema.Array(Schema.NonEmptyString)),
  stateDate: Model.FieldOption(DateTimeUtc),
  effectiveFrom: DateTimeUtc,
  externalUrl: ExternalUrl,
  pdfAssetId: Model.FieldOption(ContentAssetId),
  availability: ContentAvailability,
  downloadable: Schema.Boolean,
  publishedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class EliBuildsRow extends Model.Class<EliBuildsRow>('api/database/EliBuildsRow')({
  id: Model.GeneratedByDb(EliBuildId),
  identifier: EliIdentifier,
  editionId: Model.FieldOption(DocumentEditionId),
  report: nullableJsonColumn(EliBuildReport),
  amendments: nullableJsonColumn(EliAmendments),
}) {}

class DocumentSectionContentsRow extends Model.Class<DocumentSectionContentsRow>(
  'api/database/DocumentSectionContentsRow',
)({
  editionId: DocumentEditionId,
  address: DocumentSectionAddress,
  parentAddress: Model.FieldOption(DocumentSectionAddress),
  position: Schema.Int,
  title: Model.FieldOption(Schema.NonEmptyString),
  marker: Model.FieldOption(Schema.NonEmptyString),
  status: DocumentSectionStatus,
  content: nullableJsonColumn(RichContent),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class SectionRelocationsRow extends Model.Class<SectionRelocationsRow>(
  'api/database/SectionRelocationsRow',
)({
  editionId: DocumentEditionId,
  fromEditionId: Model.FieldOption(DocumentEditionId),
  fromAddress: DocumentSectionAddress,
  toAddress: DocumentSectionAddress,
  reason: Schema.String,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class PathDocumentsRow extends Model.Class<PathDocumentsRow>('api/database/PathDocumentsRow')({
  qualificationPathId: QualificationPathId,
  documentId: ReferenceDocumentId,
  position: PathDocumentPosition,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QuestionReferencesRow extends Model.Class<QuestionReferencesRow>(
  'api/database/QuestionReferencesRow',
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

class WrittenQuestionsRow extends Model.Class<WrittenQuestionsRow>(
  'api/database/WrittenQuestionsRow',
)({
  id: WrittenQuestionId,
  documentId: ReferenceDocumentId,
  currentRevisionId: Model.FieldOption(QuestionRevisionId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QuestionRevisionsRow extends Model.Class<QuestionRevisionsRow>(
  'api/database/QuestionRevisionsRow',
)({
  id: QuestionRevisionId,
  questionId: WrittenQuestionId,
  body: QuestionBodyText,
  explanation: jsonColumn(RichContent),
  publishedAt: Model.FieldOption(DateTimeUtc),
  withdrawnAt: Model.FieldOption(DateTimeUtc),
  withdrawalReason: Model.FieldOption(WithdrawalReason),
  changeKind: Model.FieldOption(RecordedChangeKind),
  substantiveRevisionId: Model.FieldOption(QuestionRevisionId),
  draftVersion: QuestionDraftVersion,
  authorId: Model.FieldOption(UserId),
  origin: QuestionOrigin,
  verifiedAt: Model.FieldOption(DateTimeUtc),
  verifiedBy: Model.FieldOption(UserId),
  verificationReasoning: Model.FieldOption(VerificationReasoning),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QuestionAnswersRow extends Model.Class<QuestionAnswersRow>('api/database/QuestionAnswersRow')(
  {
    id: QuestionAnswerId,
    questionRevisionId: QuestionRevisionId,
    text: QuestionAnswerText,
    isCorrect: Schema.Boolean,
    createdAt: Model.GeneratedByDb(DateTimeUtc),
    updatedAt: Model.GeneratedByDb(DateTimeUtc),
  },
) {}

class WrittenQuestionPathChangesRow extends Model.Class<WrittenQuestionPathChangesRow>(
  'api/database/WrittenQuestionPathChangesRow',
)({
  id: Model.GeneratedByDb(QuestionPathChangeId),
  questionId: WrittenQuestionId,
  qualificationPathId: QualificationPathId,
  actorId: Model.FieldOption(UserId),
  change: QuestionPathChange,
  changedAt: DateTimeUtc,
}) {}

class PathQuestionsRow extends Model.Class<PathQuestionsRow>('api/database/PathQuestionsRow')({
  qualificationPathId: QualificationPathId,
  documentId: ReferenceDocumentId,
  questionId: WrittenQuestionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralQuestionCategoriesRow extends Model.Class<OralQuestionCategoriesRow>(
  'api/database/OralQuestionCategoriesRow',
)({
  id: OralQuestionCategoryId,
  name: Schema.String,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class PathOralCategoriesRow extends Model.Class<PathOralCategoriesRow>(
  'api/database/PathOralCategoriesRow',
)({
  qualificationPathId: QualificationPathId,
  categoryId: OralQuestionCategoryId,
  position: PathOralCategoryPosition,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralQuestionsRow extends Model.Class<OralQuestionsRow>('api/database/OralQuestionsRow')({
  id: OralQuestionId,
  categoryId: OralQuestionCategoryId,
  categoryPosition: OralCategoryPosition,
  currentRevisionId: Model.FieldOption(OralRevisionId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class PathOralQuestionsRow extends Model.Class<PathOralQuestionsRow>(
  'api/database/PathOralQuestionsRow',
)({
  qualificationPathId: QualificationPathId,
  categoryId: OralQuestionCategoryId,
  questionId: OralQuestionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralRevisionsRow extends Model.Class<OralRevisionsRow>('api/database/OralRevisionsRow')({
  id: OralRevisionId,
  questionId: OralQuestionId,
  body: jsonColumn(RichContent),
  answer: jsonColumn(RichContent),
  publishedAt: Model.FieldOption(DateTimeUtc),
  withdrawnAt: Model.FieldOption(DateTimeUtc),
  withdrawalReason: Model.FieldOption(WithdrawalReason),
  changeKind: RecordedChangeKind,
  substantiveRevisionId: OralRevisionId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
  draftVersion: QuestionDraftVersion,
  authorId: Model.FieldOption(UserId),
  origin: QuestionOrigin,
  verifiedAt: Model.FieldOption(DateTimeUtc),
  verifiedBy: Model.FieldOption(UserId),
  verificationReasoning: Model.FieldOption(VerificationReasoning),
}) {}

class OralQuestionStructureChangesRow extends Model.Class<OralQuestionStructureChangesRow>(
  'api/database/OralQuestionStructureChangesRow',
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
  'api/database/OralQuestionRegionalLinksRow',
)({
  id: Model.GeneratedByDb(OralRegionalLinkId),
  questionId: OralQuestionId,
  districtChamberId: DistrictChamberId,
  sourceKind: Model.FieldOption(RegionalSourceKind),
  recordedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  recalledQuestionSetId: Model.FieldOption(RecalledQuestionSetId),
}) {}

class OralKnowledgeChecksRow extends Model.Class<OralKnowledgeChecksRow>(
  'api/database/OralKnowledgeChecksRow',
)({
  id: OralKnowledgeCheckId,
  questionId: OralQuestionId,
  currentRevisionId: Model.FieldOption(OralKnowledgeCheckRevisionId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralKnowledgeCheckRevisionsRow extends Model.Class<OralKnowledgeCheckRevisionsRow>(
  'api/database/OralKnowledgeCheckRevisionsRow',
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
  'api/database/OralKnowledgeCheckOptionsRow',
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
  'api/database/EditorialRevisionsRow',
)({
  type: QuestionContentRevisionKind,
  questionId: Uuid,
  revisionId: Uuid,
  current: Schema.Boolean,
  questionText: Schema.OptionFromNullOr(Schema.String),
  oralBody: Schema.OptionFromNullOr(AnyRichContent),
  solution: AnyRichContent,
}) {}

export const contentAssets = Table.make('content_assets', ContentAssetsRow)

export const contentUploads = Table.make('content_uploads', ContentUploadsRow)

export const referenceDocuments = Table.make('reference_documents', ReferenceDocumentsRow)

export const documentEditions = Table.make('document_editions', DocumentEditionsRow)

class EditionOfficialFilesRow extends Model.Class<EditionOfficialFilesRow>(
  'api/database/EditionOfficialFilesRow',
)({
  editionId: DocumentEditionId,
  position: Schema.Int,
  assetId: ContentAssetId,
  title: Schema.NonEmptyString,
  sourceUrl: ExternalUrl,
}) {}

export const editionOfficialFiles = Table.make('edition_official_files', EditionOfficialFilesRow)
export const eliBuilds = Table.make('eli_builds', EliBuildsRow)

export const documentSectionContents = Table.make(
  'document_section_contents',
  DocumentSectionContentsRow,
)

export const sectionRelocations = Table.make('section_relocations', SectionRelocationsRow)

export const pathDocuments = Table.make('path_documents', PathDocumentsRow)

export const questionReferences = Table.make('question_references', QuestionReferencesRow)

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
