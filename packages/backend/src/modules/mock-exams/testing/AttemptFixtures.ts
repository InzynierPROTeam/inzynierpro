import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  ExamBlueprintId,
  ExamSectionPosition,
  firstExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  AttemptQuestionPosition,
  initialAttemptQuestionVersion,
  MockExamAttemptId,
  submittedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Duration, Option } from 'effect'

import type { AttemptQuestion } from '../domain/AttemptQuestion.js'
import { MockExamAttempt } from '../domain/MockExamAttempt.js'

export const uuid = (suffix: number) =>
  `0190a000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

export const startedAt = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')

export const minutesIn = (minutes: number) => DateTime.add(startedAt, { minutes })

export const attemptFields = {
  id: MockExamAttemptId.make(uuid(1)),
  userId: UserId.make(uuid(2)),
  pathId: QualificationPathId.make(uuid(3)),
  goalVersion: UserExamGoalVersion.make(1),
  blueprintId: ExamBlueprintId.make(uuid(4)),
  blueprintVersion: firstExamBlueprintVersion,
  retryOf: Option.none<MockExamAttemptId>(),
  startedAt,
  duration: Duration.minutes(10),
  closedPauses: [],
}

export const inProgress = MockExamAttempt.cases.InProgress.make(attemptFields)

export const pausedAt = (minutes: number) =>
  MockExamAttempt.cases.Paused.make({ ...attemptFields, pausedAt: minutesIn(minutes) })

export const finished = MockExamAttempt.cases.Finished.make({
  ...attemptFields,
  finishedAt: minutesIn(4),
  endReason: submittedAttempt,
})

export const abandoned = MockExamAttempt.cases.Abandoned.make({
  ...attemptFields,
  abandonedAt: minutesIn(4),
})

export const answerId = (suffix: number) => QuestionAnswerId.make(uuid(100 + suffix))

export const unansweredQuestion: AttemptQuestion = {
  position: AttemptQuestionPosition.make(1),
  section: ExamSectionPosition.make(1),
  questionId: WrittenQuestionId.make(uuid(5)),
  questionRevisionId: QuestionRevisionId.make(uuid(6)),
  body: 'Question',
  answers: [
    { id: answerId(1), text: 'A' },
    { id: answerId(2), text: 'B' },
  ],
  isWithdrawn: false,
  selectedAnswerId: Option.none(),
  answeredAt: Option.none(),
  isFlagged: false,
  version: initialAttemptQuestionVersion,
}
