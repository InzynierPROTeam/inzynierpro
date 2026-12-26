import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Option } from 'effect'
import { LearningAchievement } from '~backend/modules/gamification/public.js'

import type { OralStudySession } from './OralStudySession.js'

export const endedSessionAchievements = (
  session: OralStudySession,
): ReadonlyArray<LearningAchievement> =>
  session.questions.some(({ selfAssessment }) => Option.isSome(selfAssessment))
    ? [LearningAchievement.FinishedSession({ part: oralExamAccess, kind: session.kind })]
    : []
