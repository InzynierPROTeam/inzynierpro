import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const ProcessStageId = Uuid.pipe(Schema.brand('ProcessStageId'))

export type ProcessStageId = typeof ProcessStageId.Type

export const ProcessStageDateId = Uuid.pipe(Schema.brand('ProcessStageDateId'))

export type ProcessStageDateId = typeof ProcessStageDateId.Type

export const ProcessStageCode = Schema.String.check(
  Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
).pipe(Schema.brand('ProcessStageCode'))

export type ProcessStageCode = typeof ProcessStageCode.Type

export const writtenExamProcessStageCode = ProcessStageCode.make('written-exam')
export const oralExamProcessStageCode = ProcessStageCode.make('oral-exam')

export const formalitiesProcessStagePhase = 'formalities'
export const examProcessStagePhase = 'exam'
export const afterExamProcessStagePhase = 'after-exam'

export const processStagePhases = [
  formalitiesProcessStagePhase,
  examProcessStagePhase,
  afterExamProcessStagePhase,
] as const

export const ProcessStagePhase = Schema.Literals(processStagePhases)

export type ProcessStagePhase = typeof ProcessStagePhase.Type

export const examSessionStageDateScope = 'exam-session'
export const sharedStageDateScope = 'shared'
export const districtStageDateScope = 'district'
export const personalStageDateScope = 'personal'

export const stageDateScopes = [
  examSessionStageDateScope,
  sharedStageDateScope,
  districtStageDateScope,
  personalStageDateScope,
] as const

export const StageDateScope = Schema.Literals(stageDateScopes)

export type StageDateScope = typeof StageDateScope.Type

export const passedStageDateTiming = 'passed'
export const ongoingStageDateTiming = 'ongoing'
export const upcomingStageDateTiming = 'upcoming'

export const stageDateTimings = [
  passedStageDateTiming,
  ongoingStageDateTiming,
  upcomingStageDateTiming,
] as const

export const StageDateTiming = Schema.Literals(stageDateTimings)

export type StageDateTiming = typeof StageDateTiming.Type

export const ProcessGuidePosition = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('ProcessGuidePosition'),
)

export type ProcessGuidePosition = typeof ProcessGuidePosition.Type

export const maxProcessStageNameLength = 200
export const maxChecklistItemTextLength = 500
export const maxProcessSortOrder = 1000
export const changedStageDateDays = 7

export const processStageRecord = 'process-stage'
export const stageDateRecord = 'stage-date'
export const checklistItemRecord = 'checklist-item'
