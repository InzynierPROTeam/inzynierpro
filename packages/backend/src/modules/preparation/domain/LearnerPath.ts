import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { ExamAccessScope } from '@inzpro/domain/modules/preparation/exam-access'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type DateTime, type Option, Schema } from 'effect'
import {
  DistrictChamber,
  type PathSelection,
  QualificationKind,
  QualificationPath,
  QualificationScope,
  Specialization,
} from '~backend/modules/qualifications/public.js'

export const UserExamGoal = Schema.Struct({
  version: UserExamGoalVersion,
  examSessionId: ExamSessionId,
  sessionName: Schema.String,
  sessionIsConfirmed: Schema.Boolean,
  writtenAt: DateTimeUtc,
  oralPlanningAt: DateTimeUtc,
  oralExamDate: Schema.OptionFromNullOr(DateTimeUtc),
  accessScopeAtChange: ExamAccessScope,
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

export type PathLearner = {
  readonly userId: UserId
  readonly accessScope: ExamAccessScope
}

export type NewExamGoal = {
  readonly version: UserExamGoalVersion
  readonly examSessionId: ExamSessionId
  readonly accessScopeAtChange: ExamAccessScope
  readonly oralExamDate: Option.Option<DateTime.Utc>
}

export type PathConfiguration = PathSelection & {
  readonly accessScope: ExamAccessScope
  readonly examSessionId: ExamSessionId
  readonly oralExamDate: Option.Option<DateTime.Utc>
}

export type PathOutcome = {
  readonly qualificationPathId: QualificationPathId
  readonly existing: boolean
  readonly archived: boolean
}

export type SessionLearner = {
  readonly userId: UserId
  readonly qualificationPathId: QualificationPathId
}
