import type {
  DistrictChamberCode,
  DistrictChamberId,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  DistrictChamberEntry,
  ExamSessionEntry,
  ManagedExamSession,
} from '../../domain/ManagedChambers.js'

export const recordDeleted = 'deleted'
export const recordMissing = 'missing'
export const recordInUse = 'in-use'

export type RecordDeletion = typeof recordDeleted | typeof recordMissing | typeof recordInUse

export type NewDistrictChamber = DistrictChamberEntry & {
  readonly code: DistrictChamberCode
  readonly generalChamberId: GeneralChamberId
}

export class ChamberDirectoryRepository extends Context.Service<
  ChamberDirectoryRepository,
  {
    readonly lockGeneralChamber: (
      code: string,
    ) => Effect.Effect<Option.Option<GeneralChamberId>, InfrastructureError>
    readonly hasGeneralChamber: (
      id: GeneralChamberId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly createSession: (
      generalChamberId: GeneralChamberId,
      entry: ExamSessionEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<ExamSessionId, InfrastructureError>
    readonly lockSession: (
      id: ExamSessionId,
    ) => Effect.Effect<Option.Option<ManagedExamSession>, InfrastructureError>
    readonly saveSession: (
      id: ExamSessionId,
      entry: ExamSessionEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteSession: (
      id: ExamSessionId,
    ) => Effect.Effect<RecordDeletion, InfrastructureError>
    readonly checkSession: (
      id: ExamSessionId,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly checkDistrictChamber: (
      id: DistrictChamberId,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly hasDistrictChamberCode: (
      code: DistrictChamberCode,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly isDistrictOrderTaken: (
      generalChamberId: GeneralChamberId,
      sortOrder: number,
      exceptId: Option.Option<DistrictChamberId>,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly createDistrictChamber: (
      chamber: NewDistrictChamber,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<DistrictChamberId, InfrastructureError>
    readonly lockDistrictChamberOwner: (
      id: DistrictChamberId,
    ) => Effect.Effect<Option.Option<GeneralChamberId>, InfrastructureError>
    readonly saveDistrictChamber: (
      id: DistrictChamberId,
      entry: DistrictChamberEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteDistrictChamber: (
      id: DistrictChamberId,
    ) => Effect.Effect<RecordDeletion, InfrastructureError>
  }
>()('backend/qualifications/ChamberDirectoryRepository') {}
