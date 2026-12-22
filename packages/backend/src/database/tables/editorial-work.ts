import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  Assessment,
  RedactionField,
  WorkEvent,
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkSource,
  WorkSourceType,
  WorkStatus,
  WorkTargetType,
} from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { jsonColumn } from '~backend/database/JsonColumn.js'
import * as Table from '~backend/database/Table.js'

class WorkRedactionRow extends Model.Class<WorkRedactionRow>('api/database/WorkRedactionRow')({
  id: Model.GeneratedByDb(Uuid),
  itemId: WorkItemId,
  type: WorkSource,
  sourceId: Uuid,
  field: RedactionField,
  position: Schema.Int,
  original: Schema.String,
  actorId: Model.FieldOption(UserId),
  expiresAt: DateTimeUtc,
}) {}

export const workRedactions = Table.make('work_redactions', WorkRedactionRow)

class WorkItemsRow extends Model.Class<WorkItemsRow>('api/database/WorkItemsRow')({
  id: Model.GeneratedByDb(WorkItemId),
  kind: WorkKind,
  title: Model.FieldOption(Schema.String),
  description: Schema.String,
  status: WorkStatus,
  priority: WorkPriority,
  assigneeId: Model.FieldOption(UserId),
  previousId: Model.FieldOption(WorkItemId),
  mergedInto: Model.FieldOption(WorkItemId),
  resolvingRevisionId: Model.FieldOption(Uuid),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WorkEventsRow extends Model.Class<WorkEventsRow>('api/database/WorkEventsRow')({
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
}) {}

class WorkSourcesRow extends Model.Class<WorkSourcesRow>('api/database/WorkSourcesRow')({
  itemId: WorkItemId,
  type: WorkSourceType,
  sourceId: Uuid,
  pathId: Model.FieldOption(QualificationPathId),
}) {}

class WorkTargetsRow extends Model.Class<WorkTargetsRow>('api/database/WorkTargetsRow')({
  itemId: WorkItemId,
  type: WorkTargetType,
  targetId: Uuid,
}) {}

class WorkAssessmentsRow extends Model.Class<WorkAssessmentsRow>('api/database/WorkAssessmentsRow')(
  {
    sourceId: Uuid,
    position: Schema.Int,
    assessment: Assessment,
    questionId: Model.FieldOption(WrittenQuestionId),
  },
) {}

export const workItems = Table.make('work_items', WorkItemsRow)

export const workEvents = Table.make('work_events', WorkEventsRow)

const submissionReference = Schema.Union([
  Schema.Struct({ type: Schema.Literal('question_report'), id: QuestionReportId }),
  Schema.Struct({ type: Schema.Literal('app_report'), id: AppReportId }),
  Schema.Struct({ type: Schema.Literal('recalled_question_set'), id: RecalledQuestionSetId }),
])

const questionTarget = Schema.Struct({ type: QuestionContentRevisionKind, targetId: Uuid })

const workSourcesTable = Table.make('work_sources', WorkSourcesRow)

const workTargetsTable = Table.make('work_targets', WorkTargetsRow)

export const workSources: typeof workSourcesTable & {
  readonly buildIdSchema: typeof EliBuildId
  readonly submissionType: typeof WorkSource
  readonly submissionReference: typeof submissionReference
} = Object.assign(workSourcesTable, {
  buildIdSchema: EliBuildId,
  submissionType: WorkSource,
  submissionReference,
})

export const workTargets: typeof workTargetsTable & {
  readonly editionIdSchema: typeof DocumentEditionId
  readonly questionRow: typeof questionTarget
} = Object.assign(workTargetsTable, {
  editionIdSchema: DocumentEditionId,
  questionRow: questionTarget,
})

export const workAssessments = Table.make('work_assessments', WorkAssessmentsRow)

class ReferenceChecksRow extends Model.Class<ReferenceChecksRow>('api/database/ReferenceChecksRow')(
  {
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
  },
) {}

class FragmentImpactDecisionsRow extends Model.Class<FragmentImpactDecisionsRow>(
  'api/database/FragmentImpactDecisionsRow',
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
  'api/database/ReferenceCheckVerificationsRow',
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
