import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  ProcessStageCode,
  ProcessStageId,
  ProcessStagePhase,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'

export const ProcessStage = Schema.Struct({
  id: ProcessStageId,
  code: ProcessStageCode,
  name: Schema.NonEmptyString,
  phase: ProcessStagePhase,
  description: RichContent,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
})

export type ProcessStage = typeof ProcessStage.Type

export const PublishedStageDate = Schema.Struct({
  stageId: ProcessStageId,
  districtChamberId: Schema.OptionFromNullOr(DistrictChamberId),
  startsAt: DateTimeUtc,
  endsAt: Schema.OptionFromNullOr(DateTimeUtc),
  isConfirmed: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  changedAt: Schema.OptionFromNullOr(DateTimeUtc),
})

export type PublishedStageDate = typeof PublishedStageDate.Type

export const RemovedStageDate = Schema.Struct({
  stageId: ProcessStageId,
  districtChamberId: Schema.OptionFromNullOr(DistrictChamberId),
  startsAt: DateTimeUtc,
  endsAt: Schema.OptionFromNullOr(DateTimeUtc),
  isConfirmed: Schema.Boolean,
  removedAt: Schema.OptionFromNullOr(DateTimeUtc),
})

export type RemovedStageDate = typeof RemovedStageDate.Type

export type ProcessSchedule = {
  readonly stages: ReadonlyArray<ProcessStage>
  readonly dates: ReadonlyArray<PublishedStageDate>
  readonly removedDistrictDates: ReadonlyArray<RemovedStageDate>
}
