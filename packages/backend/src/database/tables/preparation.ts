import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Model } from 'effect/schema'
import * as Table from '~backend/database/Table.js'

class UserQualificationPathsRow extends Model.Class<UserQualificationPathsRow>(
  'api/database/UserQualificationPathsRow',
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

class UserExamGoalsRow extends Model.Class<UserExamGoalsRow>('api/database/UserExamGoalsRow')({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  version: UserExamGoalVersion,
  examSessionId: ExamSessionId,
  accessScope: ExamAccessScope,
  oralExamDate: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const userQualificationPaths = Table.make(
  'user_qualification_paths',
  UserQualificationPathsRow,
)

export const userExamGoals = Table.make('user_exam_goals', UserExamGoalsRow)
