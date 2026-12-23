import {
  dailyCountPlanPreference,
  DailyPlanSettingsVersion,
  DailyQuestionCount,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { addWarsawDays } from '@inzpro/utils/date'
import { DateTime } from 'effect'

import type { DailyPlanKey } from '../application/ports/DailyPlanRepository.js'
import type { DailyPlanSettings, NewDailyPlan } from '../domain/DailyPlan.js'
import { LearningRoundNumber } from '../domain/LearningRound.js'
import { studyDayOf } from '../domain/StudyDay.js'

export const now = DateTime.makeUnsafe('2027-03-20T10:00:00.000Z')

export const day = (offset: number) => addWarsawDays(studyDayOf(now).start, offset)

export const key: DailyPlanKey = {
  userId: UserId.make('0190a000-0000-7000-8000-000000000001'),
  pathId: QualificationPathId.make('0190a000-0000-7000-8000-000000000002'),
  part: writtenExamAccess,
}

export const planOn = (offset: number, fields: Partial<NewDailyPlan> = {}): NewDailyPlan => ({
  studyDay: day(offset),
  round: LearningRoundNumber.make(1),
  targetDate: day(offset + 9),
  remainingQuestionCount: QuestionCount.make(20),
  targetQuestionCount: QuestionCount.make(2),
  settingsVersion: DailyPlanSettingsVersion.make(1),
  ...fields,
})

export const fixedCount = (version: number, count: number): DailyPlanSettings => ({
  version: DailyPlanSettingsVersion.make(version),
  preference: {
    mode: dailyCountPlanPreference,
    dailyQuestionCount: DailyQuestionCount.make(count),
  },
})
