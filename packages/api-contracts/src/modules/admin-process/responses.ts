import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import {
  ProcessStageCode,
  ProcessStageDateId,
  ProcessStageId,
  ProcessStagePhase,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { Schema } from 'effect'
import { ResolvedRichContent } from '~api-contracts/modules/learning-content/responses.js'

export const ManagedProcessStage = Schema.Struct({
  id: ProcessStageId,
  code: ProcessStageCode,
  name: Schema.NonEmptyString,
  phase: ProcessStagePhase,
  description: ResolvedRichContent,
  sortOrder: Schema.Int,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: UtcIsoDateTime,
})

export type ManagedProcessStage = typeof ManagedProcessStage.Type

export const ManagedStageDate = Schema.Struct({
  id: ProcessStageDateId,
  stageId: ProcessStageId,
  examSessionId: ExamSessionId,
  districtChamberId: Schema.NullOr(DistrictChamberId),
  startsAt: UtcIsoDateTime,
  endsAt: Schema.NullOr(UtcIsoDateTime),
  isConfirmed: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: UtcIsoDateTime,
})

export type ManagedStageDate = typeof ManagedStageDate.Type

export const ManagedChecklistItem = Schema.Struct({
  id: ChecklistItemId,
  text: Schema.NonEmptyString,
  stageId: Schema.NullOr(ProcessStageId),
  sortOrder: Schema.Int,
  carriesOver: Schema.Boolean,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: UtcIsoDateTime,
})

export type ManagedChecklistItem = typeof ManagedChecklistItem.Type

export const ManagedProcess = Schema.Struct({
  stages: Schema.Array(ManagedProcessStage),
  dates: Schema.Array(ManagedStageDate),
  checklistItems: Schema.Array(ManagedChecklistItem),
})

export type ManagedProcess = typeof ManagedProcess.Type

export const CreatedProcessStage = Schema.Struct({ id: ProcessStageId })

export const SavedStageDate = Schema.Struct({ id: ProcessStageDateId })

export const CreatedChecklistItem = Schema.Struct({ id: ChecklistItemId })
