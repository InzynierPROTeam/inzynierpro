import { type DateTime, Option } from 'effect'
import type { UserExamGoal } from '~backend/modules/preparation/domain/PreparationModel.js'

export const oralExamAt = (
  goal: Pick<UserExamGoal, 'oralExamDate' | 'oralPlanningAt'>,
): DateTime.Utc => Option.getOrElse(goal.oralExamDate, () => goal.oralPlanningAt)
