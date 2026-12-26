import { submittedAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Option } from 'effect'
import { LearningAchievement } from '~backend/modules/gamification/public.js'

import * as ExamScoringPolicy from './ExamScoringPolicy.js'
import type { AnswerSheet, MockExamResult } from './ExamScoringPolicy.js'
import type { FinishedAttempt } from './MockExamAttempt.js'

const passedExamsForBadge = 5

const answersOf = (sheet: AnswerSheet) =>
  sheet.questions.flatMap(question =>
    question.isWithdrawn
      ? []
      : Option.toArray(
          Option.map(question.answer, answer => ({
            ...answer,
            position: question.position,
            questionId: question.questionId,
            questionRevisionId: question.questionRevisionId,
            isAnsweredCorrectly: ExamScoringPolicy.isAnsweredCorrectly(question),
          })),
        ),
  )

export const rewardOf = (exam: {
  readonly attempt: FinishedAttempt
  readonly sheet: AnswerSheet
  readonly result: MockExamResult
  readonly passedFullExamsBefore: number
}) => {
  const { attempt, result } = exam
  const isFullExam = Option.isNone(attempt.retryOf)
  const passed = Option.getOrElse(result.passed, () => false)

  const achievementRules: ReadonlyArray<readonly [LearningAchievement, boolean]> = [
    [LearningAchievement.PerfectMockExam(), result.incorrect === 0 && result.scored > 0],
    [
      LearningAchievement.PassedMockExamWithoutPause(),
      result.pauseCount === 0 && attempt.endReason === submittedAttempt,
    ],
    [
      LearningAchievement.PassedFiveMockExams(),
      exam.passedFullExamsBefore + 1 >= passedExamsForBadge,
    ],
  ]

  return {
    answers: answersOf(exam.sheet),
    finishedExam: isFullExam ? Option.some({ attemptId: attempt.id, passed }) : Option.none(),
    achievements:
      isFullExam && passed
        ? achievementRules.flatMap(([achievement, isEarned]) => (isEarned ? [achievement] : []))
        : [],
  }
}
