import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  GuidelinesChangeNote,
  GuidelinesVersionId,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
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
import { jsonColumn } from '~backend/runtime/database/JsonColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

class WorkItemsRow extends Model.Class<WorkItemsRow>('backend/database/WorkItemsRow')({
  id: Model.GeneratedByDb(WorkItemId),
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
