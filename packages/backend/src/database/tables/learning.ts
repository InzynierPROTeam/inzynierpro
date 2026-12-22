import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  DailyPlanSettingsVersion,
  DailyQuestionCount,
  PlanPreferenceMode,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Model } from 'effect/schema'
import * as Table from '~backend/database/Table.js'
import { LearningRoundNumber } from '~backend/modules/learning/domain/LearningRoundModel.js'

class WrittenDailyPlanSettingsRow extends Model.Class<WrittenDailyPlanSettingsRow>(
  'api/database/WrittenDailyPlanSettingsRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  version: DailyPlanSettingsVersion,
  mode: PlanPreferenceMode,
  targetDate: Model.FieldOption(DateTimeUtc),
  dailyQuestionCount: Model.FieldOption(DailyQuestionCount),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class WrittenDailyPlansRow extends Model.Class<WrittenDailyPlansRow>(
  'api/database/WrittenDailyPlansRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  studyDay: DateTimeUtc,
  roundNumber: LearningRoundNumber,
  targetDate: DateTimeUtc,
  remainingQuestionCount: QuestionCount,
  targetQuestionCount: QuestionCount,
  completedQuestionCount: QuestionCount,
  planSettingsVersion: DailyPlanSettingsVersion,
  roundCompletedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const writtenDailyPlanSettings = Table.make(
  'written_daily_plan_settings',
  WrittenDailyPlanSettingsRow,
)

export const writtenDailyPlans = Table.make('written_daily_plans', WrittenDailyPlansRow)

class OralDailyPlanSettingsRow extends Model.Class<OralDailyPlanSettingsRow>(
  'api/database/OralDailyPlanSettingsRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  version: DailyPlanSettingsVersion,
  mode: PlanPreferenceMode,
  targetDate: Model.FieldOption(DateTimeUtc),
  dailyQuestionCount: Model.FieldOption(DailyQuestionCount),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OralDailyPlansRow extends Model.Class<OralDailyPlansRow>('api/database/OralDailyPlansRow')({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  studyDay: DateTimeUtc,
  roundNumber: LearningRoundNumber,
  targetDate: DateTimeUtc,
  remainingQuestionCount: QuestionCount,
  targetQuestionCount: QuestionCount,
  completedQuestionCount: QuestionCount,
  planSettingsVersion: DailyPlanSettingsVersion,
  roundCompletedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const oralDailyPlanSettings = Table.make(
  'oral_daily_plan_settings',
  OralDailyPlanSettingsRow,
)

export const oralDailyPlans = Table.make('oral_daily_plans', OralDailyPlansRow)
