import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { DateTime } from 'effect'

export type ExamSessionEntry = {
  readonly name: string
  readonly writtenAt: DateTime.Utc
  readonly isConfirmed: boolean
  readonly oralPlanningAt: DateTime.Utc
  readonly selectionClosesAt: DateTime.Utc
  readonly published: boolean
  readonly sourceUrl: string
}

export type ManagedExamSession = ExamSessionEntry & {
  readonly checkedAt: DateTime.Utc
  readonly id: ExamSessionId
  readonly generalChamberId: GeneralChamberId
}

export type DistrictChamberEntry = {
  readonly name: string
  readonly shortName: string
  readonly sortOrder: number
  readonly published: boolean
  readonly sourceUrl: string
}

export type ManagedDistrictChamber = DistrictChamberEntry & {
  readonly checkedAt: DateTime.Utc
  readonly id: DistrictChamberId
  readonly generalChamberId: GeneralChamberId
  readonly code: string
}

export type ManagedGeneralChamber = {
  readonly id: GeneralChamberId
  readonly code: string
  readonly shortName: string
}
