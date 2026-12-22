import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import { type DateTime, type Option, Schema } from 'effect'
import { DistrictChamber } from '~backend/modules/exam-calendar/domain/DistrictChamberModel.js'
import {
  type PathSelection,
  QualificationKind,
  QualificationPath,
  QualificationScope,
  Specialization,
} from '~backend/modules/qualification-paths/domain/QualificationPathModel.js'

export const UserExamGoal = Schema.Struct({
  version: UserExamGoalVersion,
  examSessionId: ExamSessionId,
  sessionName: Schema.String,
  sessionIsConfirmed: Schema.Boolean,
  writtenAt: DateTimeUtc,
  oralPlanningAt: DateTimeUtc,
  oralExamDate: Schema.OptionFromNullOr(DateTimeUtc),
  accessScope: ExamAccessScope,
})

export type UserExamGoal = typeof UserExamGoal.Type

export const UserQualificationPath = Schema.Struct({
  ...QualificationPath.fields,
  specialization: Specialization,
  qualificationKind: QualificationKind,
  qualificationScope: QualificationScope,
  accessScope: ExamAccessScope,
  version: UserQualificationPathVersion,
  archived: Schema.Boolean,
  generalChamberId: GeneralChamberId,
  districtChamber: Schema.OptionFromNullOr(DistrictChamber),
  goal: UserExamGoal,
})

export type UserQualificationPath = typeof UserQualificationPath.Type

export type PathConfiguration = PathSelection & {
  readonly accessScope: ExamAccessScope
  readonly examSessionId: ExamSessionId
  readonly oralExamDate: Option.Option<DateTime.Utc>
}

export type GoalChange = {
  readonly examSessionId: ExamSessionId
  readonly oralExamDate: Option.Option<DateTime.Utc>
  readonly expectedVersion: UserExamGoalVersion
}

export type PathLearner = {
  readonly userId: UserId
  readonly accessScope: ExamAccessScope
}
