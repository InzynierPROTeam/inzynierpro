import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import {
  ProcessStageCode,
  ProcessStageDateId,
  ProcessStageId,
  ProcessStagePhase,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { jsonColumn } from '~backend/database/JsonColumn.js'
import * as Table from '~backend/database/Table.js'
import { ChecklistSequence } from '~backend/modules/qualification-process/domain/ChecklistModel.js'

class ProcessStageRow extends Model.Class<ProcessStageRow>('api/database/ProcessStageRow')({
  id: Model.GeneratedByDb(ProcessStageId),
  generalChamberId: GeneralChamberId,
  code: ProcessStageCode,
  name: Schema.NonEmptyString,
  description: jsonColumn(RichContent),
  phase: ProcessStagePhase,
  sortOrder: Schema.Int,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ProcessStageDateRow extends Model.Class<ProcessStageDateRow>(
  'api/database/ProcessStageDateRow',
)({
  id: Model.GeneratedByDb(ProcessStageDateId),
  stageId: ProcessStageId,
  examSessionId: ExamSessionId,
  districtChamberId: Model.FieldOption(DistrictChamberId),
  startsAt: DateTimeUtc,
  endsAt: Model.FieldOption(DateTimeUtc),
  isConfirmed: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ChecklistItemRow extends Model.Class<ChecklistItemRow>('api/database/ChecklistItemRow')({
  id: Model.GeneratedByDb(ChecklistItemId),
  generalChamberId: GeneralChamberId,
  stageId: Model.FieldOption(ProcessStageId),
  text: Schema.NonEmptyString,
  sortOrder: Schema.Int,
  carriesOver: Schema.Boolean,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class UserChecklistRow extends Model.Class<UserChecklistRow>('api/database/UserChecklistRow')({
  id: Model.GeneratedByDb(UserQualificationChecklistId),
  userId: UserId,
  qualificationPathId: QualificationPathId,
  sequence: ChecklistSequence,
  examSessionId: ExamSessionId,
  createdAt: DateTimeUtc,
}) {}

class UserChecklistMarkRow extends Model.Class<UserChecklistMarkRow>(
  'api/database/UserChecklistMarkRow',
)({
  id: Model.GeneratedByDb(Schema.String),
  checklistId: UserQualificationChecklistId,
  userId: UserId,
  qualificationPathId: QualificationPathId,
  itemId: ChecklistItemId,
  isTicked: Schema.Boolean,
  changedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const processStages = Table.make('process_stages', ProcessStageRow)

export const processStageDates = Table.make('process_stage_dates', ProcessStageDateRow)

export const checklistItems = Table.make('checklist_items', ChecklistItemRow)

export const userChecklists = Table.make('user_qualification_checklists', UserChecklistRow)

export const userChecklistMarks = Table.make(
  'user_qualification_checklist_marks',
  UserChecklistMarkRow,
)
