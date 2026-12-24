import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class ExamCalendarRepository extends Context.Service<
  ExamCalendarRepository,
  {
    readonly lockSession: (id: ExamSessionId) => Effect.Effect<void, InfrastructureError>
    readonly lockDistrictChamber: (
      id: DistrictChamberId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/qualifications/ExamCalendarRepository') {}
