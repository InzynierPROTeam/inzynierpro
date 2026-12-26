import type { CursorPage } from '@inzpro/domain/common/pagination'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPageRequest,
  InvalidCursor,
} from '~backend/runtime/database/CursorPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { DistrictChamber } from '../../domain/DistrictChamber.js'
import type { ExamSessionOption, ExamSessionSummary } from '../../domain/ExamSession.js'
import type { SessionSelectionCriteria } from '../../domain/SessionSelectionPolicy.js'

export class ExamCalendarReader extends Context.Service<
  ExamCalendarReader,
  {
    readonly sessionsForSpecialization: (
      specializationId: SpecializationId,
      criteria: SessionSelectionCriteria,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ExamSessionOption>, InfrastructureError | InvalidCursor>
    readonly sessionsForPath: (
      pathId: QualificationPathId,
      criteria: SessionSelectionCriteria,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ExamSessionOption>, InfrastructureError | InvalidCursor>
    readonly isSelectableSession: (
      pathId: QualificationPathId,
      sessionId: ExamSessionId,
      criteria: SessionSelectionCriteria,
    ) => Effect.Effect<boolean, InfrastructureError>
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
    readonly districtChambers: (
      generalChamberId: GeneralChamberId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<DistrictChamber>, InfrastructureError | InvalidCursor>
  }
>()('backend/qualifications/ExamCalendarReader') {}
