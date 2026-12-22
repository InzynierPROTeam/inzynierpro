import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Context, type Effect } from 'effect'
import type { NewCalendarSession } from '~backend/modules/exam-calendar/domain/ExamSessionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class ExamCalendarRepository extends Context.Service<
  ExamCalendarRepository,
  {
    readonly create: (
      session: NewCalendarSession,
    ) => Effect.Effect<ExamSessionId, InfrastructureError>
    readonly closeSelection: (
      id: ExamSessionId,
      at: DateTimeUtc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly lock: (id: ExamSessionId) => Effect.Effect<void, InfrastructureError>
    readonly lockDistrictChamber: (
      id: DistrictChamberId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/exam-calendar/ExamCalendarRepository') {}
