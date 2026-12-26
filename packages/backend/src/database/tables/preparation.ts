import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { ChecklistSequence } from '~backend/modules/preparation/domain/QualificationChecklist.js'
import * as Table from '~backend/runtime/database/Table.js'

class UserChecklistRow extends Model.Class<UserChecklistRow>('backend/database/UserChecklistRow')({
  id: Model.GeneratedByDb(UserQualificationChecklistId),
  userId: UserId,
  qualificationPathId: QualificationPathId,
  sequence: ChecklistSequence,
  examSessionId: ExamSessionId,
  createdAt: DateTimeUtc,
}) {}

class UserChecklistMarkRow extends Model.Class<UserChecklistMarkRow>(
  'backend/database/UserChecklistMarkRow',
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

export const userChecklists = Table.make('user_qualification_checklists', UserChecklistRow)

export const userChecklistMarks = Table.make(
  'user_qualification_checklist_marks',
  UserChecklistMarkRow,
)

class UserQualificationPathsRow extends Model.Class<UserQualificationPathsRow>(
  'backend/database/UserQualificationPathsRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  accessScope: ExamAccessScope,
  districtChamberId: Model.FieldOption(DistrictChamberId),
  version: UserQualificationPathVersion,
  archivedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class UserExamGoalsRow extends Model.Class<UserExamGoalsRow>('backend/database/UserExamGoalsRow')({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  version: UserExamGoalVersion,
  examSessionId: ExamSessionId,
  accessScopeAtChange: ExamAccessScope,
  oralExamDate: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const userQualificationPaths = Table.make(
  'user_qualification_paths',
  UserQualificationPathsRow,
)

export const userExamGoals = Table.make('user_exam_goals', UserExamGoalsRow)
