import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChecklistItem } from '../../domain/ChecklistItem.js'
import type { ProcessSchedule } from '../../domain/ProcessStage.js'

export class OfficialProcessReader extends Context.Service<
  OfficialProcessReader,
  {
    readonly schedule: (
      generalChamberId: GeneralChamberId,
      examSessionId: ExamSessionId,
      districtChamberId: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<ProcessSchedule, InfrastructureError>
    readonly checklistItems: (
      generalChamberId: GeneralChamberId,
    ) => Effect.Effect<ReadonlyArray<ChecklistItem>, InfrastructureError>
    readonly carryingOverItemIds: (
      generalChamberId: GeneralChamberId,
    ) => Effect.Effect<ReadonlyArray<ChecklistItemId>, InfrastructureError>
  }
>()('backend/qualifications/OfficialProcessReader') {}
