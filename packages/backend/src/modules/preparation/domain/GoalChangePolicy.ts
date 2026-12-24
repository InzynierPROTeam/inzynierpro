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

const repeatsSessionMove = (
  goal: CurrentGoal,
  change: GoalChange,
  previous: Option.Option<CurrentGoal>,
) =>
  Option.isNone(goal.oralExamDate) &&
  nextUserExamGoalVersion(change.expectedVersion) === goal.version &&
  Option.exists(
    previous,
    before =>
      before.version === change.expectedVersion &&
      before.examSessionId !== goal.examSessionId &&
      Equal.equals(before.oralExamDate, change.oralExamDate),
  )

export const decideGoalChange = (
  goal: CurrentGoal,
  change: GoalChange,
  previous: Option.Option<CurrentGoal> = Option.none(),
) => {
  const isNewSession = change.examSessionId !== goal.examSessionId
  const repeatsOralDate = Equal.equals(change.oralExamDate, goal.oralExamDate)

  if (!isNewSession && (repeatsOralDate || repeatsSessionMove(goal, change, previous))) {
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
