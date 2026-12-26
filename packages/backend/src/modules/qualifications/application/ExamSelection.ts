import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, DateTime, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  DistrictChamberNotSelectable,
  ExamSessionNotSelectable,
} from '../domain/QualificationErrors.js'
import * as SessionSelectionPolicy from '../domain/SessionSelectionPolicy.js'
import { ExamCalendarReader } from './ports/ExamCalendarReader.js'
import { ExamCalendarRepository } from './ports/ExamCalendarRepository.js'

export class ExamSelection extends Context.Service<
  ExamSelection,
  {
    readonly lockEligibleSession: (
      pathId: QualificationPathId,
      sessionId: ExamSessionId,
      accessScope: ExamAccessScope,
    ) => Effect.Effect<void, InfrastructureError | ExamSessionNotSelectable>
    readonly lockEligibleDistrictChamber: (
      pathId: QualificationPathId,
      districtChamberId: DistrictChamberId,
    ) => Effect.Effect<void, InfrastructureError | DistrictChamberNotSelectable>
  }
>()('backend/qualifications/ExamSelection') {
  static readonly layer = Layer.effect(
    ExamSelection,
    Effect.gen(function* () {
      const examCalendarReader = yield* ExamCalendarReader
      const examCalendarRepository = yield* ExamCalendarRepository

      return ExamSelection.of({
        lockEligibleSession: Effect.fn('Qualifications.ExamSelection.lockEligibleSession')(
          function* (pathId, sessionId, accessScope) {
            yield* examCalendarRepository.lockSession(sessionId)

            const criteria = SessionSelectionPolicy.selectionCriteria(
              accessScope,
              yield* DateTime.now,
            )

            if (!(yield* examCalendarReader.isSelectableSession(pathId, sessionId, criteria))) {
              return yield* new ExamSessionNotSelectable()
            }
          },
        ),
        lockEligibleDistrictChamber: Effect.fn(
          'Qualifications.ExamSelection.lockEligibleDistrictChamber',
        )(function* (pathId, districtChamberId) {
          yield* examCalendarRepository.lockDistrictChamber(districtChamberId)

          if (!(yield* examCalendarReader.isDistrictChamberOnPath(pathId, districtChamberId))) {
            return yield* new DistrictChamberNotSelectable()
          }
        }),
      })
    }),
  )
}
