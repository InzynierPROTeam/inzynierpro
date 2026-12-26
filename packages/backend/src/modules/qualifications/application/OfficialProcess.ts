import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import { Context, Effect, Layer, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChecklistItem } from '../domain/ChecklistItem.js'
import type { ProcessSchedule } from '../domain/ProcessStage.js'
import { OfficialProcessReader } from './ports/OfficialProcessReader.js'

export class OfficialProcess extends Context.Service<
  OfficialProcess,
  {
    readonly scheduleFor: (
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
>()('backend/qualifications/OfficialProcess') {
  static readonly layer = Layer.effect(
    OfficialProcess,
    Effect.gen(function* () {
      const officialProcessReader = yield* OfficialProcessReader

      return OfficialProcess.of({
        scheduleFor: Effect.fn('Qualifications.OfficialProcess.scheduleFor')(
          (generalChamberId, examSessionId, districtChamberId) =>
            officialProcessReader.schedule(generalChamberId, examSessionId, districtChamberId),
        ),
        checklistItems: Effect.fn('Qualifications.OfficialProcess.checklistItems')(
          generalChamberId => officialProcessReader.checklistItems(generalChamberId),
        ),
        carryingOverItemIds: Effect.fn('Qualifications.OfficialProcess.carryingOverItemIds')(
          generalChamberId => officialProcessReader.carryingOverItemIds(generalChamberId),
        ),
      })
    }),
  )
}
