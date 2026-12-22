import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Context, type Effect } from 'effect'
import type { NewCalendarSession } from '~backend/modules/exam-calendar/domain/ExamSessionModel.js'

import type { ExamCalendarWriteError } from './Errors.js'

export class ExamCalendarRepository extends Context.Service<
  ExamCalendarRepository,
  {
    readonly create: (
      session: NewCalendarSession,
    ) => Effect.Effect<ExamSessionId, ExamCalendarWriteError>
    readonly closeSelection: (
      id: ExamSessionId,
      at: DateTimeUtc,
    ) => Effect.Effect<void, ExamCalendarWriteError>
    readonly lock: (id: ExamSessionId) => Effect.Effect<void, ExamCalendarWriteError>
    readonly lockDistrictChamber: (
      id: DistrictChamberId,
    ) => Effect.Effect<void, ExamCalendarWriteError>
  }
>()('api/modules/exam-calendar/ExamCalendarRepository') {}
