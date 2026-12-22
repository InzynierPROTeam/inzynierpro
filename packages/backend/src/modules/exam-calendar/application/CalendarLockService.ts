import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Context, Effect, Layer } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamCalendarRepository } from './ExamCalendarRepository.js'

export class CalendarLockService extends Context.Service<
  CalendarLockService,
  {
    readonly lockSession: (sessionId: ExamSessionId) => Effect.Effect<void, InfrastructureError>
    readonly lockDistrictChamber: (
      districtChamberId: DistrictChamberId,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/exam-calendar/CalendarLockService') {
  static readonly layer = Layer.effect(
    CalendarLockService,
    Effect.gen(function* () {
      const examCalendarRepository = yield* ExamCalendarRepository

      return CalendarLockService.of({
        lockSession: Effect.fn('CalendarLockService.lockSession')(sessionId =>
          examCalendarRepository.lock(sessionId),
        ),
        lockDistrictChamber: Effect.fn('CalendarLockService.lockDistrictChamber')(
          districtChamberId => examCalendarRepository.lockDistrictChamber(districtChamberId),
        ),
      })
    }),
  )
}
