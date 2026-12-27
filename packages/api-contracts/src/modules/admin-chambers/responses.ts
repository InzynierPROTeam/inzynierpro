import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Schema } from 'effect'

export const ManagedExamSession = Schema.Struct({
  id: ExamSessionId,
  generalChamberId: GeneralChamberId,
  name: Schema.NonEmptyString,
  writtenAt: UtcIsoDateTime,
  isConfirmed: Schema.Boolean,
  oralPlanningAt: UtcIsoDateTime,
  selectionClosesAt: UtcIsoDateTime,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: UtcIsoDateTime,
})

export type ManagedExamSession = typeof ManagedExamSession.Type

export const ManagedDistrictChamber = Schema.Struct({
  id: DistrictChamberId,
  generalChamberId: GeneralChamberId,
  code: Schema.NonEmptyString,
  name: Schema.NonEmptyString,
  shortName: Schema.NonEmptyString,
  sortOrder: Schema.Int,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: UtcIsoDateTime,
})

export type ManagedDistrictChamber = typeof ManagedDistrictChamber.Type

export const ManagedChambers = Schema.Struct({
  generalChambers: Schema.Array(
    Schema.Struct({
      id: GeneralChamberId,
      code: Schema.NonEmptyString,
      shortName: Schema.NonEmptyString,
    }),
  ),
  districtChambers: Schema.Array(ManagedDistrictChamber),
  sessions: Schema.Array(ManagedExamSession),
})

export type ManagedChambers = typeof ManagedChambers.Type

export const CreatedExamSession = Schema.Struct({ id: ExamSessionId })

export const CreatedDistrictChamber = Schema.Struct({ id: DistrictChamberId })
