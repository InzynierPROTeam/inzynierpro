import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  type ProcessGuidePosition,
  ProcessStageCode,
  ProcessStageId,
  ProcessStagePhase,
  type StageDateScope,
  type StageDateTiming,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { type DateTime, type Option, Schema } from 'effect'
import type { DistrictChamber } from '~backend/modules/exam-calendar/domain/DistrictChamberModel.js'
import type { ExamSessionOption } from '~backend/modules/exam-calendar/domain/ExamSessionModel.js'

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
})

export type PublishedStageDate = typeof PublishedStageDate.Type

export type ProcessSchedule = {
  readonly stages: ReadonlyArray<ProcessStage>
  readonly dates: ReadonlyArray<PublishedStageDate>
}

export type StageDateSource = {
  readonly url: string
  readonly checkedAt: DateTime.Utc
}

export type StageDate = {
  readonly scope: StageDateScope
  readonly startsAt: DateTime.Utc
  readonly endsAt: Option.Option<DateTime.Utc>
  readonly isConfirmed: boolean
  readonly timing: StageDateTiming
  readonly source: Option.Option<StageDateSource>
}

export type ProcessGuideStage = ProcessStage & {
  readonly date: Option.Option<StageDate>
}

export type ProcessGuide = {
  readonly examSession: ExamSessionOption
  readonly districtChamber: Option.Option<DistrictChamber>
  readonly today: DateTime.Utc
  readonly currentPosition: ProcessGuidePosition
  readonly stages: ReadonlyArray<ProcessGuideStage>
}
