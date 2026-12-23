import {
  type BadgeCode,
  fivePassedMockExamsBadge,
  perfectMockExamBadge,
  unpausedMockExamPassBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { submittedAttempt } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Array as Arr, DateTime, Option } from 'effect'
import { DailyXpAwardLimit } from '~backend/modules/learning-xp/public.js'
import { studyDayOf } from '~backend/modules/learning/public.js'

import * as ExamScoringPolicy from './ExamScoringPolicy.js'
import type { AnswerSheet, MockExamResult } from './ExamScoringPolicy.js'
import type { FinishedAttempt } from './MockExamAttempt.js'

const examAwards = { answer: 1, correctAnswer: 1, finished: 10, passed: 10 } as const
const finishedExamDailyLimit = DailyXpAwardLimit.make(3)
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
            xp: LearningXp.make(
              examAwards.answer +
                (ExamScoringPolicy.isAnsweredCorrectly(question) ? examAwards.correctAnswer : 0),
            ),
          })),
        ),
  )

const studyDaysOf = (answers: ReturnType<typeof answersOf>) => {
  const byTime = Arr.sortWith(answers, answer => answer.answeredAt, DateTime.Order)

  return Arr.isReadonlyArrayNonEmpty(byTime)
    ? Arr.groupWith(byTime, (left, right) =>
        DateTime.Equivalence(studyDayOf(left.answeredAt).start, studyDayOf(right.answeredAt).start),
      ).map(day => ({ answeredAt: day[0].answeredAt, answerCount: day.length }))
    : []
}

export const rewardOf = (exam: {
  readonly attempt: FinishedAttempt
  readonly sheet: AnswerSheet
  readonly result: MockExamResult
  readonly passedFullExamsBefore: number
}) => {
  const { attempt, result } = exam
  const answers = answersOf(exam.sheet)
  const isFullExam = Option.isNone(attempt.retryOf)
  const passed = Option.getOrElse(result.passed, () => false)
  const passedFullExam = isFullExam && passed

  const badgeRules: ReadonlyArray<readonly [BadgeCode, boolean]> = [
    [perfectMockExamBadge, result.incorrect === 0 && result.scored > 0],
    [unpausedMockExamPassBadge, result.pauseCount === 0 && attempt.endReason === submittedAttempt],
    [fivePassedMockExamsBadge, exam.passedFullExamsBefore + 1 >= passedExamsForBadge],
  ]

  return {
    answers,
    studyDays: studyDaysOf(answers),
    completion: isFullExam
      ? Option.some({
          amount: LearningXp.make(examAwards.finished + (passed ? examAwards.passed : 0)),
          dailyLimit: finishedExamDailyLimit,
        })
      : Option.none(),
    passedFullExam,
    badges: passedFullExam
      ? badgeRules.flatMap(([badge, isEarned]) => (isEarned ? [badge] : []))
      : [],
  }
}
