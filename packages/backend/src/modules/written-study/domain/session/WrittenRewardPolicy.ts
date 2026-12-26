import { regularStudySession } from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Option } from 'effect'
import { LearningAchievement } from '~backend/modules/gamification/public.js'

import type { WrittenStudySession } from './WrittenStudySession.js'

const perfectSessionMinimumQuestions = 10

const isPerfectSession = ({ kind, questions }: WrittenStudySession) =>
  kind === regularStudySession &&
  questions.length >= perfectSessionMinimumQuestions &&
  questions.every(({ answer }) =>
    Option.exists(answer, ({ isCorrect, isAssisted }) => isCorrect && !isAssisted),
  )

export const endedSessionAchievements = (
  session: WrittenStudySession,
): ReadonlyArray<LearningAchievement> => [
  ...(session.questions.some(({ answer }) => Option.isSome(answer))
    ? [LearningAchievement.FinishedSession({ part: writtenExamAccess, kind: session.kind })]
    : []),
  ...(isPerfectSession(session) ? [LearningAchievement.PerfectWrittenSession()] : []),
]
