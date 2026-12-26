import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, DateTime, Effect, Layer, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { DistrictChamber } from '../domain/DistrictChamber.js'
import type { ExamSessionOption, ExamSessionSummary } from '../domain/ExamSession.js'
import * as SessionSelectionPolicy from '../domain/SessionSelectionPolicy.js'
import { ExamCalendarReader } from './ports/ExamCalendarReader.js'

export class ExamCalendar extends Context.Service<
  ExamCalendar,
  {
    readonly sessionsForPath: (
      pathId: QualificationPathId,
      accessScope: ExamAccessScope,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ExamSessionOption>, InfrastructureError | InvalidCursor>
    readonly isSessionOnPath: (
      pathId: QualificationPathId,
      sessionId: ExamSessionId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly isDistrictChamberOnPath: (
      pathId: QualificationPathId,
      districtChamberId: DistrictChamberId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly findSession: (
      sessionId: ExamSessionId,
    ) => Effect.Effect<Option.Option<ExamSessionSummary>, InfrastructureError>
    readonly findDistrictChamber: (
      districtChamberId: DistrictChamberId,
    ) => Effect.Effect<Option.Option<DistrictChamber>, InfrastructureError>
  }
>()('backend/qualifications/ExamCalendar') {
  static readonly layer = Layer.effect(
    ExamCalendar,
    Effect.gen(function* () {
      const examCalendarReader = yield* ExamCalendarReader

      return ExamCalendar.of({
        sessionsForPath: Effect.fn('Qualifications.ExamCalendar.sessionsForPath')(
          function* (pathId, accessScope, page) {
            const criteria = SessionSelectionPolicy.selectionCriteria(
              accessScope,
              yield* DateTime.now,
            )

            return yield* examCalendarReader.sessionsForPath(pathId, criteria, page)
          },
        ),
        isSessionOnPath: Effect.fn('Qualifications.ExamCalendar.isSessionOnPath')(
          (pathId, sessionId) => examCalendarReader.isSessionOnPath(pathId, sessionId),
        ),
        isDistrictChamberOnPath: Effect.fn('Qualifications.ExamCalendar.isDistrictChamberOnPath')(
          (pathId, districtChamberId) =>
            examCalendarReader.isDistrictChamberOnPath(pathId, districtChamberId),
        ),
        findSession: Effect.fn('Qualifications.ExamCalendar.findSession')(sessionId =>
          examCalendarReader.findSession(sessionId),
        ),
        findDistrictChamber: Effect.fn('Qualifications.ExamCalendar.findDistrictChamber')(
          districtChamberId => examCalendarReader.findDistrictChamber(districtChamberId),
        ),
      })
    }),
  )
}
