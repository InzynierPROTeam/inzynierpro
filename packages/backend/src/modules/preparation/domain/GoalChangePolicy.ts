import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  nextUserExamGoalVersion,
  type UserExamGoalVersion,
} from '@inzpro/domain/modules/preparation/user-exam-goal'
import { type DateTime, Effect, Equal, Option } from 'effect'

import type { UserExamGoal } from './LearnerPath.js'
import { StaleExamGoal } from './PreparationErrors.js'

export type GoalChange = {
  readonly examSessionId: ExamSessionId
  readonly oralExamDate: Option.Option<DateTime.Utc>
  readonly expectedVersion: UserExamGoalVersion
}

type CurrentGoal = Pick<UserExamGoal, 'version' | 'examSessionId' | 'oralExamDate'>

export const decideGoalChange = (goal: CurrentGoal, change: GoalChange) => {
  const isNewSession = change.examSessionId !== goal.examSessionId
  const repeatsOralDate = Equal.equals(change.oralExamDate, goal.oralExamDate)

  if (!isNewSession && repeatsOralDate) {
    return Effect.succeedNone
  }

  if (change.expectedVersion !== goal.version) {
    return Effect.fail(new StaleExamGoal())
  }

  return Effect.succeedSome({
    version: nextUserExamGoalVersion(goal.version),
    examSessionId: change.examSessionId,
    oralExamDate: isNewSession && repeatsOralDate ? Option.none() : change.oralExamDate,
    isNewSession,
  })
}
