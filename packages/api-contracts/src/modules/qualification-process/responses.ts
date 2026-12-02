import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  ProcessGuidePosition,
  ProcessStageCode,
  ProcessStageId,
  ProcessStagePhase,
  StageDateScope,
  StageDateTiming,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Schema } from 'effect'
import {
  DistrictChamber,
  ExamSessionOption,
} from '~api-contracts/modules/exam-calendar/responses.js'
import { ResolvedRichContent } from '~api-contracts/modules/learning-content/responses.js'

export const StageDateSource = Schema.Struct({
  url: Schema.NonEmptyString,
  checkedAt: UtcIsoDateTime,
})

export type StageDateSource = typeof StageDateSource.Type

export const StageDate = Schema.Struct({
  scope: StageDateScope,
  startsAt: UtcIsoDateTime,
  endsAt: Schema.NullOr(UtcIsoDateTime),
  isConfirmed: Schema.Boolean,
  timing: StageDateTiming,
  // CONTRACT: null when `scope` is `exam-session` (the session's own written exam date) or `personal` (the learner's own oral exam date).
  source: Schema.NullOr(StageDateSource),
})

export type StageDate = typeof StageDate.Type

export const ProcessGuideStage = Schema.Struct({
  id: ProcessStageId,
  code: ProcessStageCode,
  name: Schema.NonEmptyString,
  phase: ProcessStagePhase,
  description: ResolvedRichContent,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: UtcIsoDateTime,
  date: Schema.NullOr(StageDate),
})

export type ProcessGuideStage = typeof ProcessGuideStage.Type

export const ProcessGuideResponse = Schema.Struct({
  examSession: ExamSessionOption,
  districtChamber: Schema.NullOr(DistrictChamber),
  today: UtcIsoDateTime,
  // CONTRACT: index of the first stage dated ongoing or upcoming; once every dated stage has passed, the index after the last dated stage; 0 when no stage is dated.
  currentPosition: ProcessGuidePosition,
  stages: Schema.Array(ProcessGuideStage),
})

export type ProcessGuideResponse = typeof ProcessGuideResponse.Type
