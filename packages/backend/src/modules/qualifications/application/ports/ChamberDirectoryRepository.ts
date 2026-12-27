import type {
  DistrictChamberCode,
  DistrictChamberId,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Context, type Effect, type Option } from 'effect'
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
    readonly findGeneralChamber: (
      code: string,
    ) => Effect.Effect<Option.Option<GeneralChamberId>, InfrastructureError>
    readonly hasGeneralChamber: (
      id: GeneralChamberId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly createSession: (
      generalChamberId: GeneralChamberId,
      entry: ExamSessionEntry,
    ) => Effect.Effect<ExamSessionId, InfrastructureError>
    readonly lockSession: (
      id: ExamSessionId,
    ) => Effect.Effect<Option.Option<ManagedExamSession>, InfrastructureError>
    readonly saveSession: (
      id: ExamSessionId,
      entry: ExamSessionEntry,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteSession: (
      id: ExamSessionId,
    ) => Effect.Effect<RecordDeletion, InfrastructureError>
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
    ) => Effect.Effect<DistrictChamberId, InfrastructureError>
    readonly lockDistrictChamberOwner: (
      id: DistrictChamberId,
    ) => Effect.Effect<Option.Option<GeneralChamberId>, InfrastructureError>
    readonly saveDistrictChamber: (
      id: DistrictChamberId,
      entry: DistrictChamberEntry,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteDistrictChamber: (
      id: DistrictChamberId,
    ) => Effect.Effect<RecordDeletion, InfrastructureError>
  }
>()('backend/qualifications/ChamberDirectoryRepository') {}
