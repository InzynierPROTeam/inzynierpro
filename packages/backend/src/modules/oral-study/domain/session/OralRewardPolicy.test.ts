import { describe, expect, it } from '@effect/vitest'
import {
  regularStudySession,
  reviewStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { LearningAchievement } from '~backend/modules/gamification/public.js'

import * as StudyFixtures from '../../testing/StudyFixtures.js'
import * as OralRewardPolicy from './OralRewardPolicy.js'

const { assessed, sheetQuestion, studySession } = StudyFixtures

const finished = (kind: typeof regularStudySession | typeof reviewStudySession) =>
  LearningAchievement.FinishedSession({ part: oralExamAccess, kind })

describe('OralRewardPolicy', () => {
  it.each([
    ['nothing for a session without assessments', studySession(), []],
    [
      'the finished session once something was assessed',
      studySession([assessed(1), sheetQuestion(2)]),
      [finished(regularStudySession)],
    ],
    [
      'the finished review',
      studySession([assessed(1, 'hard')], { kind: reviewStudySession }),
      [finished(reviewStudySession)],
    ],
  ] as const)('names %s', (_, session, achievements) => {
    expect(OralRewardPolicy.endedSessionAchievements(session)).toEqual(achievements)
  })
})
