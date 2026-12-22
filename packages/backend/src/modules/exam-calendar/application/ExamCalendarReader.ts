import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Context, type Effect, type Option } from 'effect'
import type {
  CursorPage,
  CursorPageRequest,
  InvalidCursor,
} from '~backend/database/CursorPagination.js'
import type { DistrictChamber } from '~backend/modules/exam-calendar/domain/DistrictChamberModel.js'
import type {
  ExamSessionOption,
  ExamSessionSummary,
} from '~backend/modules/exam-calendar/domain/ExamSessionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class ExamCalendarReader extends Context.Service<
  ExamCalendarReader,
  {
    readonly sessions: (
      specializationId: SpecializationId,
      accessScope: ExamAccessScope,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ExamSessionOption>, InfrastructureError | InvalidCursor>
    readonly sessionsForPath: (
      pathId: QualificationPathId,
      accessScope: ExamAccessScope,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<ExamSessionOption>, InfrastructureError | InvalidCursor>
    readonly isEligible: (
      pathId: QualificationPathId,
      sessionId: ExamSessionId,
      accessScope: ExamAccessScope,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly isPublishedPathSession: (
      pathId: QualificationPathId,
      sessionId: ExamSessionId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly session: (
      sessionId: ExamSessionId,
    ) => Effect.Effect<Option.Option<ExamSessionSummary>, InfrastructureError>
    readonly districtChamber: (
      districtChamberId: DistrictChamberId,
    ) => Effect.Effect<Option.Option<DistrictChamber>, InfrastructureError>
    readonly districtChambers: (
      generalChamberId: GeneralChamberId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<DistrictChamber>, InfrastructureError | InvalidCursor>
    readonly isDistrictChamberEligible: (
      pathId: QualificationPathId,
      districtChamberId: DistrictChamberId,
    ) => Effect.Effect<boolean, InfrastructureError>
  }
>()('api/modules/exam-calendar/ExamCalendarReader') {}
