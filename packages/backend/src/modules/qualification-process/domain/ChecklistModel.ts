import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { ProcessStageId } from '@inzpro/domain/modules/qualification-process/process-stage'
import { type DateTime, type Option, Schema } from 'effect'
import { ExamSessionOption } from '~backend/modules/exam-calendar/domain/ExamSessionModel.js'

export const ChecklistSequence = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('ChecklistSequence'),
)

export type ChecklistSequence = typeof ChecklistSequence.Type

export const ChecklistItem = Schema.Struct({
  id: ChecklistItemId,
  text: Schema.NonEmptyString,
  stageId: Schema.OptionFromNullOr(ProcessStageId),
  carriesOver: Schema.Boolean,
})

export type ChecklistItem = typeof ChecklistItem.Type

export const ChecklistHeader = Schema.Struct({
  id: UserQualificationChecklistId,
  sequence: ChecklistSequence,
  examSessionId: ExamSessionId,
  createdAt: DateTimeUtc,
})

export type ChecklistHeader = typeof ChecklistHeader.Type

export const ArchivedChecklistHeader = Schema.Struct({
  ...ChecklistHeader.fields,
  examSession: ExamSessionOption,
})

export type ArchivedChecklistHeader = typeof ArchivedChecklistHeader.Type

export const ChecklistTick = Schema.Struct({
  checklistId: UserQualificationChecklistId,
  itemId: ChecklistItemId,
  tickedAt: DateTimeUtc,
})

export type ChecklistTick = typeof ChecklistTick.Type

export type ChecklistEntry = ChecklistItem & {
  readonly tickedAt: Option.Option<DateTime.Utc>
}

export type QualificationChecklist = {
  readonly id: UserQualificationChecklistId
  readonly examSession: ExamSessionOption
  readonly createdAt: DateTime.Utc
  readonly entries: ReadonlyArray<ChecklistEntry>
}
