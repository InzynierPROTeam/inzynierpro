import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  DailyPlanSettingsVersion,
  DailyQuestionCount,
  PlanPreferenceMode,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Model } from 'effect/schema'
import { LearningRoundNumber } from '~backend/modules/learning/domain/LearningRound.js'
import { studyDayColumn } from '~backend/runtime/database/StudyDayColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

class DailyPlanSettingsRow extends Model.Class<DailyPlanSettingsRow>(
  'backend/database/DailyPlanSettingsRow',
)({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  examPart: ExamPart,
  version: DailyPlanSettingsVersion,
  mode: PlanPreferenceMode,
  targetDate: Model.FieldOption(studyDayColumn),
  dailyQuestionCount: Model.FieldOption(DailyQuestionCount),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class DailyPlanRow extends Model.Class<DailyPlanRow>('backend/database/DailyPlanRow')({
  userId: UserId,
  qualificationPathId: QualificationPathId,
  examPart: ExamPart,
  studyDay: studyDayColumn,
  roundNumber: LearningRoundNumber,
  targetDate: studyDayColumn,
  remainingQuestionCount: QuestionCount,
  targetQuestionCount: QuestionCount,
  completedQuestionCount: QuestionCount,
  planSettingsVersion: DailyPlanSettingsVersion,
  roundCompletedAt: Model.FieldOption(DateTimeUtc),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const dailyPlanSettings = Table.make('daily_plan_settings', DailyPlanSettingsRow)

export const dailyPlans = Table.make('daily_plans', DailyPlanRow)
