import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import type {
  checklistItemRecord,
  ProcessStageCode,
  ProcessStageDateId,
  ProcessStageId,
  ProcessStagePhase,
  processStageRecord,
  stageDateRecord,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { DateTime, Option } from 'effect'

export type ProcessStageEntry = {
  readonly name: string
  readonly phase: ProcessStagePhase
  readonly description: RichContent
  readonly sortOrder: number
  readonly published: boolean
  readonly sourceUrl: string
}

export type StageDateScopeKey = {
  readonly stageId: ProcessStageId
  readonly examSessionId: ExamSessionId
  readonly districtChamberId: Option.Option<DistrictChamberId>
}

export type StageDateValues = {
  readonly startsAt: DateTime.Utc
  readonly endsAt: Option.Option<DateTime.Utc>
  readonly isConfirmed: boolean
}

export type StageDateEntry = StageDateValues & { readonly sourceUrl: string }

export type ChecklistItemEntry = {
  readonly text: string
  readonly stageId: Option.Option<ProcessStageId>
  readonly sortOrder: number
  readonly carriesOver: boolean
  readonly published: boolean
  readonly sourceUrl: string
}

export type ProcessRecord =
  | { readonly type: typeof processStageRecord; readonly id: ProcessStageId }
  | { readonly type: typeof stageDateRecord; readonly id: ProcessStageDateId }
  | { readonly type: typeof checklistItemRecord; readonly id: ChecklistItemId }

export type ManagedProcessStage = ProcessStageEntry & {
  readonly id: ProcessStageId
  readonly code: ProcessStageCode
  readonly checkedAt: DateTime.Utc
}

export type ManagedStageDate = StageDateEntry &
  StageDateScopeKey & {
    readonly id: ProcessStageDateId
    readonly checkedAt: DateTime.Utc
  }

export type ManagedChecklistItem = ChecklistItemEntry & {
  readonly id: ChecklistItemId
  readonly checkedAt: DateTime.Utc
}

export type ManagedProcess = {
  readonly stages: ReadonlyArray<ManagedProcessStage>
  readonly dates: ReadonlyArray<ManagedStageDate>
  readonly checklistItems: ReadonlyArray<ManagedChecklistItem>
}
