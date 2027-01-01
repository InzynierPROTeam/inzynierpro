import type { Uuid } from '@inzpro/domain/common/id'
import type {
  ChamberOfficeId,
  ChamberWebsiteId,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { GuidelinesVersionId } from '@inzpro/domain/modules/guidelines/guidelines'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  SyllabusEditionId,
  SyllabusInterpretationId,
  SyllabusSeriesId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import type { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import type {
  ProcessStageDateId,
  ProcessStageId,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { accountActor, bootstrapActor } from '@inzpro/domain/modules/staff/staff-access-change'
import type {
  assetOperations,
  bootstrapStaffOperation,
  catalogueOperations,
  chamberOperations,
  chamberProposalOperations,
  contentProposalOperations,
  documentOperations,
  editionOperations,
  examBlueprintOperations,
  guidelinesOperations,
  imageRequestOperations,
  candidateOperations,
  questionOperations,
  StaffOperation,
  startEliBuildOperation,
  syllabusOperations,
  teamOperations,
  workOperations,
} from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { type DateTime, Option } from 'effect'

export type SourceActivity =
  | { readonly operation: typeof startEliBuildOperation; readonly resourceId: EliBuildId }
  | {
      readonly operation: (typeof syllabusOperations)[number]
      readonly resourceId:
        | SyllabusSeriesId
        | SyllabusEditionId
        | SyllabusInterpretationId
        | QualificationPathId
    }
  | {
      readonly operation: (typeof documentOperations)[number]
      readonly resourceId: ReferenceDocumentId
    }
  | {
      readonly operation: (typeof editionOperations)[number]
      readonly resourceId: DocumentEditionId
    }

export type CatalogueActivity = {
  readonly operation: (typeof catalogueOperations)[number]
  readonly resourceId:
    | OralQuestionCategoryId
    | QualificationPathId
    | SpecializationId
    | QualificationKindId
    | QualificationScopeId
}

export type QuestionActivity = {
  readonly operation: (typeof questionOperations)[number]
  readonly resourceId: WrittenQuestionId | OralQuestionId | OralKnowledgeCheckId
}

export type ChamberActivity = {
  readonly operation: (typeof chamberOperations)[number]
  readonly resourceId:
    | ExamSessionId
    | DistrictChamberId
    | GeneralChamberId
    | ChamberOfficeId
    | ChamberWebsiteId
    | ProcessStageId
    | ProcessStageDateId
    | ChecklistItemId
}

type TeamActivity = {
  readonly operation: Exclude<(typeof teamOperations)[number], typeof bootstrapStaffOperation>
  readonly targetId: UserId
}

export type StaffChange =
  | TeamActivity
  | SourceActivity
  | { readonly operation: (typeof candidateOperations)[number]; readonly resourceId: Uuid }
  | { readonly operation: (typeof imageRequestOperations)[number]; readonly resourceId: Uuid }
  | CatalogueActivity
  | ChamberActivity
  | {
      readonly operation: (typeof examBlueprintOperations)[number]
      readonly resourceId: ExamBlueprintId
    }
  | QuestionActivity
  | { readonly operation: (typeof contentProposalOperations)[number]; readonly resourceId: Uuid }
  | {
      readonly operation: (typeof chamberProposalOperations)[number]
      readonly resourceId: WorkItemId
    }
  | {
      readonly operation: (typeof guidelinesOperations)[number]
      readonly resourceId: GuidelinesVersionId
    }
  | { readonly operation: (typeof workOperations)[number]; readonly resourceId: WorkItemId }
  | { readonly operation: (typeof assetOperations)[number]; readonly resourceId: ContentAssetId }

export type StaffActivity =
  | { readonly operation: typeof bootstrapStaffOperation; readonly targetId: UserId }
  | ({ readonly actorId: UserId } & StaffChange)

export type StaffActivityRecord = {
  readonly actorKind: typeof accountActor | typeof bootstrapActor
  readonly actorUserId: Option.Option<UserId>
  readonly operation: StaffOperation
  readonly targetUserId: Option.Option<UserId>
  readonly resourceId: Option.Option<Uuid>
  readonly occurredAt: DateTime.Utc
}

export const activityRecord = (
  activity: StaffActivity,
  occurredAt: DateTime.Utc,
): StaffActivityRecord => {
  const actorUserId = Option.fromNullishOr('actorId' in activity ? activity.actorId : null)

  return {
    actorKind: Option.isSome(actorUserId) ? accountActor : bootstrapActor,
    actorUserId,
    operation: activity.operation,
    targetUserId: Option.fromNullishOr('targetId' in activity ? activity.targetId : null),
    resourceId: Option.fromNullishOr('resourceId' in activity ? activity.resourceId : null),
    occurredAt,
  }
}
