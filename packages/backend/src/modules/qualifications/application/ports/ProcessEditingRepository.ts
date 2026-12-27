import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import type {
  ProcessStageCode,
  ProcessStageDateId,
  ProcessStageId,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  ChecklistItemEntry,
  ProcessRecord,
  ProcessStageEntry,
  StageDateEntry,
  StageDateScopeKey,
  StageDateValues,
} from '../../domain/ManagedProcess.js'

export type CurrentStageDate = StageDateValues & {
  readonly id: ProcessStageDateId
  readonly changedAt: Option.Option<DateTime.Utc>
}

export type NewProcessStage = ProcessStageEntry & {
  readonly generalChamberId: GeneralChamberId
  readonly code: ProcessStageCode
}

export class ProcessEditingRepository extends Context.Service<
  ProcessEditingRepository,
  {
    readonly lockChamber: (id: GeneralChamberId) => Effect.Effect<boolean, InfrastructureError>
    readonly lockStageChamber: (
      id: ProcessStageId,
    ) => Effect.Effect<Option.Option<GeneralChamberId>, InfrastructureError>
    readonly lockItemChamber: (
      id: ChecklistItemId,
    ) => Effect.Effect<Option.Option<GeneralChamberId>, InfrastructureError>
    readonly hasStageCode: (
      generalChamberId: GeneralChamberId,
      code: ProcessStageCode,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly isStageOrderTaken: (
      generalChamberId: GeneralChamberId,
      sortOrder: number,
      exceptId: Option.Option<ProcessStageId>,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly isItemOrderTaken: (
      generalChamberId: GeneralChamberId,
      sortOrder: number,
      exceptId: Option.Option<ChecklistItemId>,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly hasStage: (
      generalChamberId: GeneralChamberId,
      id: ProcessStageId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly fitsScope: (
      generalChamberId: GeneralChamberId,
      examSessionId: ExamSessionId,
      districtChamberId: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly createStage: (
      stage: NewProcessStage,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<ProcessStageId, InfrastructureError>
    readonly saveStage: (
      id: ProcessStageId,
      entry: ProcessStageEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly lockDate: (
      scope: StageDateScopeKey,
    ) => Effect.Effect<Option.Option<CurrentStageDate>, InfrastructureError>
    readonly createDate: (
      scope: StageDateScopeKey,
      entry: StageDateEntry,
      changedAt: Option.Option<DateTime.Utc>,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<ProcessStageDateId, InfrastructureError>
    readonly saveDate: (
      id: ProcessStageDateId,
      entry: StageDateEntry,
      changedAt: Option.Option<DateTime.Utc>,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly removeDate: (
      id: ProcessStageDateId,
      removedAt: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly createItem: (
      generalChamberId: GeneralChamberId,
      entry: ChecklistItemEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<ChecklistItemId, InfrastructureError>
    readonly saveItem: (
      id: ChecklistItemId,
      entry: ChecklistItemEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly checkRecord: (
      record: ProcessRecord,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/qualifications/ProcessEditingRepository') {}
