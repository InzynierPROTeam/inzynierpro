import { describe, expect, it } from '@effect/vitest'
import {
  regularStudySession,
  reviewStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { LearningAchievement } from '~backend/modules/gamification/public.js'

import * as StudyFixtures from '../../testing/StudyFixtures.js'
import * as WrittenRewardPolicy from './WrittenRewardPolicy.js'

const { answered, sheetQuestion, studySession } = StudyFixtures

const perfect = (length: number) => Array.from({ length }, (_, index) => answered(index + 1))

const finished = (kind: typeof regularStudySession | typeof reviewStudySession) =>
  LearningAchievement.FinishedSession({ part: writtenExamAccess, kind })

const perfectSession = LearningAchievement.PerfectWrittenSession()

describe('WrittenRewardPolicy', () => {
  it.each([
    ['nothing for a session without answers', studySession(), []],
    [
      'the finished session once something was answered',
      studySession([answered(1), sheetQuestion(2)]),
      [finished(regularStudySession)],
    ],
    [
      'the perfect session for ten independent correct answers',
      studySession(perfect(10)),
      [finished(regularStudySession), perfectSession],
    ],
    ['no perfect session for nine', studySession(perfect(9)), [finished(regularStudySession)]],
    [
      'no perfect session with one assisted answer',
      studySession([...perfect(9), answered(10, { isAssisted: true })]),
      [finished(regularStudySession)],
    ],
    [
      'no perfect session outside regular study',
      studySession(perfect(10), { kind: reviewStudySession }),
      [finished(reviewStudySession)],
    ],
  ] as const)('names %s', (_, session, achievements) => {
    expect(WrittenRewardPolicy.endedSessionAchievements(session)).toEqual(achievements)
  })
})
