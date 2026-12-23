import { describe, expect, it } from '@effect/vitest'
import { perfectWrittenSessionBadge } from '@inzpro/domain/modules/learning-xp/badge'
import {
  regularStudySession,
  reviewStudySession,
} from '@inzpro/domain/modules/learning/study-session'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { DateTime } from 'effect'
import { LearningAchievement } from '~backend/modules/learning-xp/public.js'

import * as StudyFixtures from '../testing/StudyFixtures.js'
import * as WrittenRewardPolicy from './WrittenRewardPolicy.js'

const { answered, sheetQuestion, studySession } = StudyFixtures

const perfect = (length: number) => Array.from({ length }, (_, index) => answered(index + 1))

const finished = (kind: typeof regularStudySession | typeof reviewStudySession) =>
  LearningAchievement.FinishedSession({ part: writtenExamAccess, kind })

describe('WrittenRewardPolicy', () => {
  it.each([
    [true, 'none', false, 3],
    [true, 'note', false, 2],
    [true, 'explanation', false, 1],
    [false, 'none', false, 1],
    [true, 'none', true, 4],
    [false, 'explanation', true, 2],
  ] as const)(
    'gives XP for correct %s with %s assistance, due review %s: %i',
    (isCorrect, assistance, isDueReview, xp) => {
      expect(WrittenRewardPolicy.writtenAnswerXp({ isCorrect, assistance, isDueReview })).toBe(xp)
    },
  )

  it('keys the award of a question by its Warsaw study date', () => {
    const questionId = StudyFixtures.questionIdOf(1)

    expect(
      WrittenRewardPolicy.writtenAnswerXpKey(
        questionId,
        DateTime.makeUnsafe('2027-01-04T23:30:00.000Z'),
      ),
    ).toBe(`written:${questionId}:2027-01-05`)
  })

  it.each([
    ['nothing for a session without answers', studySession(), [], []],
    [
      'the finished session once something was answered',
      studySession([answered(1), sheetQuestion(2)]),
      [finished(regularStudySession)],
      [],
    ],
    [
      'the badge for ten independent correct answers',
      studySession(perfect(10)),
      [finished(regularStudySession)],
      [perfectWrittenSessionBadge],
    ],
    ['no badge for nine', studySession(perfect(9)), [finished(regularStudySession)], []],
    [
      'no badge with one assisted answer',
      studySession([...perfect(9), answered(10, { isAssisted: true })]),
      [finished(regularStudySession)],
      [],
    ],
    [
      'no badge outside regular study',
      studySession(perfect(10), { kind: reviewStudySession }),
      [finished(reviewStudySession)],
      [],
    ],
  ] as const)('grants %s', (_, session, achievements, badges) => {
    expect(WrittenRewardPolicy.endedSessionRewards(session)).toEqual({ achievements, badges })
  })
})
