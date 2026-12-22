import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Context, type Effect, type Option } from 'effect'
import type { ProcessSchedule } from '~backend/modules/qualification-process/domain/ProcessStageModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class ProcessScheduleReader extends Context.Service<
  ProcessScheduleReader,
  {
    readonly schedule: (
      generalChamberId: GeneralChamberId,
      examSessionId: ExamSessionId,
      districtChamberId: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<ProcessSchedule, InfrastructureError>
  }
>()('api/modules/qualification-process/ProcessScheduleReader') {}
