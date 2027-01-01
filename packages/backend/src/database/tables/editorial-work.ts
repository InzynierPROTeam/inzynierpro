import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import {
  CandidateKind,
  CandidateOrigin,
  CandidateStatus,
} from '@inzpro/domain/modules/candidates/candidate'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  GuidelinesKind,
  GuidelinesChangeNote,
  GuidelinesVersionId,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { ChamberDataReason } from '@inzpro/domain/modules/work-items/chamber-data-check'
import {
  Assessment,
  WorkEvent,
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkSource,
  WorkSourceType,
  WorkStatus,
  WorkTargetType,
} from '@inzpro/domain/modules/work-items/work-item'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { nullableJsonColumn } from '~backend/runtime/database/JsonColumn.js'
import { jsonColumn } from '~backend/runtime/database/JsonColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

class WorkItemsRow extends Model.Class<WorkItemsRow>('backend/database/WorkItemsRow')({
  id: Model.GeneratedByDb(WorkItemId),
  categoryProposal: nullableJsonColumn(Schema.JsonObject),
  kind: WorkKind,
  title: Model.FieldOption(Schema.String),
  description: Schema.String,
  status: WorkStatus,
  priority: WorkPriority,
  assigneeId: Model.FieldOption(UserId),
  previousId: Model.FieldOption(WorkItemId),
  mergedInto: Model.FieldOption(WorkItemId),
  questionId: Model.FieldOption(Uuid),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WorkEventsRow extends Model.Class<WorkEventsRow>('backend/database/WorkEventsRow')({
  id: Model.GeneratedByDb(Uuid),
  itemId: WorkItemId,
  actorId: Model.FieldOption(UserId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  kind: WorkEvent,
  value: Model.FieldOption(Schema.String),
  sourceId: Model.FieldOption(Uuid),
  relatedId: Model.FieldOption(Uuid),
  assigneeId: Model.FieldOption(UserId),
  position: Model.FieldOption(Schema.Int),
  reason: Model.FieldOption(Schema.String),
}) {}

class WorkSourcesRow extends Model.Class<WorkSourcesRow>('backend/database/WorkSourcesRow')({
  itemId: WorkItemId,
  type: WorkSourceType,
  sourceId: Uuid,
  pathId: Model.FieldOption(QualificationPathId),
  questionType: Model.FieldOption(QuestionContentRevisionKind),
  questionId: Model.FieldOption(Uuid),
}) {}

class WorkUnattachedSourcesRow extends Model.Class<WorkUnattachedSourcesRow>(
  'backend/database/WorkUnattachedSourcesRow',
)({
  itemId: WorkItemId,
  type: WorkSource,
  sourceId: Uuid,
  pathId: Model.FieldOption(QualificationPathId),
}) {}

class WorkItemFixesRow extends Model.Class<WorkItemFixesRow>('backend/database/WorkItemFixesRow')({
  itemId: WorkItemId,
  revisionId: Uuid,
  linkedAt: Model.FieldOption(DateTimeUtc),
  publishedAt: Model.FieldOption(DateTimeUtc),
}) {}

class WorkTargetsRow extends Model.Class<WorkTargetsRow>('backend/database/WorkTargetsRow')({
  itemId: WorkItemId,
  type: WorkTargetType,
  targetId: Uuid,
}) {}

class WorkAssessmentsRow extends Model.Class<WorkAssessmentsRow>(
  'backend/database/WorkAssessmentsRow',
)({
  sourceId: Uuid,
  position: Schema.Int,
  assessment: Assessment,
  questionId: Model.FieldOption(Uuid),
}) {}

class WorkChamberDataChecksRow extends Model.Class<WorkChamberDataChecksRow>(
  'backend/database/WorkChamberDataChecksRow',
)({
  itemId: WorkItemId,
  reason: ChamberDataReason,
  examSessionId: Model.FieldOption(ExamSessionId),
}) {}

export const workChamberDataChecks = Table.make(
  'work_chamber_data_checks',
  WorkChamberDataChecksRow,
)

export const workItems = Table.make('work_items', WorkItemsRow)

export const workEvents = Table.make('work_events', WorkEventsRow)

export const workSources = Table.make('work_sources', WorkSourcesRow)

export const workUnattachedSources = Table.make('work_unattached_sources', WorkUnattachedSourcesRow)

export const workTargets = Table.make('work_targets', WorkTargetsRow)

export const workItemFixes = Table.make('work_item_fixes', WorkItemFixesRow)

export const workAssessments = Table.make('work_assessments', WorkAssessmentsRow)

class ReferenceChecksRow extends Model.Class<ReferenceChecksRow>(
  'backend/database/ReferenceChecksRow',
)({
  itemId: WorkItemId,
  fromEditionId: DocumentEditionId,
  toEditionId: DocumentEditionId,
  questionKind: QuestionContentRevisionKind,
  questionId: Uuid,
  revisionId: Uuid,
  fragments: jsonColumn(
    Schema.Array(
      Schema.Struct({
        beforeAddress: Schema.OptionFromNullOr(DocumentSectionAddress),
        afterAddress: Schema.OptionFromNullOr(DocumentSectionAddress),
      }),
    ),
  ),
}) {}

class FragmentImpactDecisionsRow extends Model.Class<FragmentImpactDecisionsRow>(
  'backend/database/FragmentImpactDecisionsRow',
)({
  id: Model.GeneratedByDb(Uuid),
  itemId: WorkItemId,
  fromEditionId: DocumentEditionId,
  toEditionId: DocumentEditionId,
  beforeAddress: Model.FieldOption(DocumentSectionAddress),
  afterAddress: Model.FieldOption(DocumentSectionAddress),
  authorId: Model.FieldOption(UserId),
  reasoning: VerificationReasoning,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ReferenceCheckVerificationsRow extends Model.Class<ReferenceCheckVerificationsRow>(
  'backend/database/ReferenceCheckVerificationsRow',
)({
  itemId: WorkItemId,
  authorId: Model.FieldOption(UserId),
  reasoning: VerificationReasoning,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const referenceChecks = Table.make('reference_checks', ReferenceChecksRow)

export const fragmentImpactDecisions = Table.make(
  'fragment_impact_decisions',
  FragmentImpactDecisionsRow,
)

export const referenceCheckVerifications = Table.make(
  'reference_check_verifications',
  ReferenceCheckVerificationsRow,
)

class EditorialGuidelineVersionsRow extends Model.Class<EditorialGuidelineVersionsRow>(
  'backend/database/EditorialGuidelineVersionsRow',
)({
  id: Model.GeneratedByDb(GuidelinesVersionId),
  kind: GuidelinesKind,
  number: GuidelinesVersionNumber,
  content: jsonColumn(RichContent),
  changeNote: GuidelinesChangeNote,
  authorId: Model.FieldOption(UserId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const editorialGuidelineVersions = Table.make(
  'editorial_guideline_versions',
  EditorialGuidelineVersionsRow,
)

class CandidateBatchesRow extends Model.Class<CandidateBatchesRow>(
  'backend/database/CandidateBatchesRow',
)({
  id: Model.GeneratedByDb(Uuid),
  origin: CandidateOrigin,
  label: Schema.String,
  description: Model.FieldOption(Schema.String),
  recalledSetId: Model.FieldOption(Uuid),
  catalogue: nullableJsonColumn(Schema.JsonObject),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QuestionCandidatesRow extends Model.Class<QuestionCandidatesRow>(
  'backend/database/QuestionCandidatesRow',
)({
  id: Model.GeneratedByDb(Uuid),
  batchId: Uuid,
  origin: CandidateOrigin,
  claimedBy: Model.FieldOption(UserId),
  claimExpiresAt: Model.FieldOption(DateTimeUtc),
  recalledPosition: Model.FieldOption(Schema.Int),
  externalId: Model.FieldOption(Uuid),
  kind: CandidateKind,
  question: Schema.String,
  metadata: jsonColumn(Schema.JsonObject),
  status: Model.GeneratedByDb(CandidateStatus),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class CandidateEventsRow extends Model.Class<CandidateEventsRow>(
  'backend/database/CandidateEventsRow',
)({
  id: Model.GeneratedByDb(Uuid),
  candidateId: Uuid,
  status: CandidateStatus,
  actorId: Model.FieldOption(UserId),
  reason: Model.FieldOption(Schema.String),
  note: Model.FieldOption(Schema.String),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class CandidateLinksRow extends Model.Class<CandidateLinksRow>(
  'backend/database/CandidateLinksRow',
)({ candidateId: Uuid, targetId: Uuid, targetType: Schema.String }) {}

class CandidateImagesRow extends Model.Class<CandidateImagesRow>(
  'backend/database/CandidateImagesRow',
)({ candidateId: Uuid, assetId: Uuid, storageKey: Schema.String }) {}

export const candidateBatches = Table.make('candidate_batches', CandidateBatchesRow)
export const questionCandidates = Table.make('question_candidates', QuestionCandidatesRow)
export const candidateEvents = Table.make('candidate_events', CandidateEventsRow)
export const candidateLinks = Table.make('candidate_links', CandidateLinksRow)
export const candidateImages = Table.make('candidate_images', CandidateImagesRow)

class OralCategoryApprovalsRow extends Model.Class<OralCategoryApprovalsRow>(
  'backend/database/OralCategoryApprovalsRow',
)({
  sourceId: Uuid,
  mappings: jsonColumn(Schema.JsonObject),
  approvedBy: Model.FieldOption(UserId),
  approvedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const oralCategoryApprovals = Table.make('oral_category_approvals', OralCategoryApprovalsRow)

class CandidateCatalogueTargetsRow extends Model.Class<CandidateCatalogueTargetsRow>(
  'backend/database/CandidateCatalogueTargetsRow',
)({
  candidateId: Uuid,
  documentId: Schema.OptionFromNullOr(Schema.String),
  categoryId: Schema.OptionFromNullOr(Schema.String),
  subcategoryId: Schema.OptionFromNullOr(Schema.String),
}) {}

export const candidateCatalogueTargets = Table.make(
  'candidate_catalogue_targets',
  CandidateCatalogueTargetsRow,
)

class ConfirmedExamReportsRow extends Model.Class<ConfirmedExamReportsRow>(
  'backend/database/ConfirmedExamReportsRow',
)({
  questionId: Uuid,
  reportId: Uuid,
  sourceKind: Schema.OptionFromNullOr(RegionalSourceKind),
  reportedAt: DateTimeUtc,
  districtChamberId: Schema.OptionFromNullOr(DistrictChamberId),
  examSessionId: Schema.OptionFromNullOr(ExamSessionId),
}) {}

export const confirmedExamReports = Table.make('confirmed_exam_reports', ConfirmedExamReportsRow)

class ApprovedCandidateEvidenceRow extends Model.Class<ApprovedCandidateEvidenceRow>(
  'backend/database/ApprovedCandidateEvidenceRow',
)({
  questionId: Uuid,
  recalledSetId: Schema.OptionFromNullOr(Uuid),
  recalledPosition: Schema.OptionFromNullOr(Schema.Int),
  independentReports: Schema.OptionFromNullOr(Schema.Int),
}) {}

export const approvedCandidateEvidence = Table.make(
  'approved_candidate_evidence',
  ApprovedCandidateEvidenceRow,
)

class DevelopedQuestionReportsRow extends Model.Class<DevelopedQuestionReportsRow>(
  'backend/database/DevelopedQuestionReportsRow',
)({
  sourceId: Uuid,
  position: Schema.Int,
  questionId: Uuid,
}) {}

export const developedQuestionReports = Table.make(
  'developed_question_reports',
  DevelopedQuestionReportsRow,
)
