import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Option } from 'effect'

import { AnswerFact, type LearningActivity } from '../domain/LearningActivity.js'

export const activityTime = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')

export const writtenAnswer = (question: number, answeredAt = activityTime) =>
  AnswerFact.Written({
    questionId: WrittenQuestionId.make(
      `0190a000-0000-7000-8000-${String(question).padStart(12, '0')}`,
    ),
    isCorrect: true,
    assistance: 'none',
    isDueReview: false,
    answeredAt,
  })

export const activityOf = (changes: Partial<LearningActivity> = {}): LearningActivity => ({
  userId: UserId.make('0190a000-0000-7000-8000-000000000001'),
  pathId: QualificationPathId.make('0190a000-0000-7000-8000-000000000002'),
  examSessionId: ExamSessionId.make('0190a000-0000-7000-8000-000000000003'),
  occurredAt: activityTime,
  answers: [],
  completedRounds: [],
  finishedExam: Option.none(),
  achievements: [],
  ...changes,
})
