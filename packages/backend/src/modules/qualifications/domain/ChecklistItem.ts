import { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import { ProcessStageId } from '@inzpro/domain/modules/qualification-process/process-stage'
import { Schema } from 'effect'

export const ChecklistItem = Schema.Struct({
  id: ChecklistItemId,
  text: Schema.NonEmptyString,
  stageId: Schema.OptionFromNullOr(ProcessStageId),
  carriesOver: Schema.Boolean,
})

export type ChecklistItem = typeof ChecklistItem.Type
