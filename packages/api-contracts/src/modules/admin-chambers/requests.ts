import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import {
  DistrictChamberCode,
  DistrictChamberId,
  maxDistrictChamberNameLength,
  maxDistrictChamberShortNameLength,
  maxDistrictChamberSortOrder,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  closesSelectionAfterExams,
  ExamSessionId,
  maxExamSessionNameLength,
} from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Schema } from 'effect'

const text = (maximumLength: number) =>
  Schema.NonEmptyString.check(Schema.isTrimmed(), Schema.isMaxLength(maximumLength))

export const ExamSessionParams = Schema.Struct({ sessionId: ExamSessionId })

export const DistrictChamberParams = Schema.Struct({ districtChamberId: DistrictChamberId })

const examSessionFields = {
  name: text(maxExamSessionNameLength),
  writtenAt: UtcIsoDateTime,
  isConfirmed: Schema.Boolean,
  oralPlanningAt: UtcIsoDateTime,
  selectionClosesAt: UtcIsoDateTime,
  published: Schema.Boolean,
  sourceUrl: ExternalUrl,
}

const selectionClose = Schema.makeFilter(closesSelectionAfterExams, {
  message: 'Selection cannot close before the exams it selects.',
})

export const ExamSessionPayload = Schema.Struct(examSessionFields).check(selectionClose)

export const NewExamSessionPayload = Schema.Struct({
  ...examSessionFields,
  generalChamberId: GeneralChamberId,
}).check(selectionClose)

const districtChamberFields = {
  name: text(maxDistrictChamberNameLength),
  shortName: text(maxDistrictChamberShortNameLength),
  sortOrder: Schema.Int.check(
    Schema.isBetween({ minimum: 0, maximum: maxDistrictChamberSortOrder }),
  ),
  published: Schema.Boolean,
  sourceUrl: ExternalUrl,
}

export const DistrictChamberPayload = Schema.Struct(districtChamberFields)

export const NewDistrictChamberPayload = Schema.Struct({
  ...districtChamberFields,
  code: DistrictChamberCode,
})
