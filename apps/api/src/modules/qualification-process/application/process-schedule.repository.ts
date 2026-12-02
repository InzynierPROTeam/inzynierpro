import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { ProcessStageDateId } from '@inzpro/domain/modules/qualification-process/process-stage'
import { Context, type Effect, type Option } from 'effect'
import type {
  ProcessStage,
  PublishedStageDate,
} from '~api/modules/qualification-process/domain/process-stage.model.js'

import type { QualificationProcessWriteError } from './errors.js'

export type ProcessStagePublication = {
  readonly generalChamberId: GeneralChamberId
  readonly sortOrder: number
  readonly published: boolean
}

export type ProcessStageDateEntry = PublishedStageDate & {
  readonly id: ProcessStageDateId
  readonly examSessionId: ExamSessionId
  readonly districtChamberId: Option.Option<DistrictChamberId>
}

export class ProcessScheduleRepository extends Context.Service<
  ProcessScheduleRepository,
  {
    readonly createStage: (
      stage: ProcessStage & ProcessStagePublication,
    ) => Effect.Effect<void, QualificationProcessWriteError>
    readonly createStageDate: (
      date: ProcessStageDateEntry,
    ) => Effect.Effect<void, QualificationProcessWriteError>
  }
>()('api/modules/qualification-process/ProcessScheduleRepository') {}
