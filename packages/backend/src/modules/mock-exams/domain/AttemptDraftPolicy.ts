import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  type AttemptQuestionVersion,
  nextAttemptQuestionVersion,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { type DateTime, Effect, Option } from 'effect'

import * as AttemptClockPolicy from './AttemptClockPolicy.js'
import type { AttemptQuestion } from './AttemptQuestion.js'
import { MockExamAttempt } from './MockExamAttempt.js'
import {
  AttemptExpired,
  AttemptQuestionConflict,
  AttemptQuestionWithdrawn,
  InvalidAttemptAnswer,
  MockExamAttemptNotInProgress,
  MockExamAttemptPaused,
} from './MockExamErrors.js'

export const requireEditable = Effect.fnUntraced(function* (
  attempt: MockExamAttempt,
  now: DateTime.Utc,
) {
  if (MockExamAttempt.guards.Paused(attempt)) {
    return yield* new MockExamAttemptPaused()
  }

  if (!MockExamAttempt.guards.InProgress(attempt)) {
    return yield* new MockExamAttemptNotInProgress()
  }

  if (AttemptClockPolicy.isDue(attempt, now)) {
    return yield* new AttemptExpired()
  }
})

export type AnswerChange = {
  readonly answerId: QuestionAnswerId
  readonly expectedVersion: AttemptQuestionVersion
  readonly at: DateTime.Utc
}

export const changeAnswer = Effect.fnUntraced(function* (
  question: AttemptQuestion,
  change: AnswerChange,
) {
  if (question.isWithdrawn) {
    return yield* new AttemptQuestionWithdrawn()
  }

  if (!question.answers.some(answer => answer.id === change.answerId)) {
    return yield* new InvalidAttemptAnswer()
  }

  if (Option.getOrNull(question.selectedAnswerId) === change.answerId) {
    return Option.none<AttemptQuestion>()
  }

  if (question.version !== change.expectedVersion) {
    return yield* new AttemptQuestionConflict({ current: question })
  }

  return Option.some<AttemptQuestion>({
    ...question,
    selectedAnswerId: Option.some(change.answerId),
    answeredAt: Option.some(change.at),
    version: nextAttemptQuestionVersion(question.version),
  })
})

export const changeFlag = (question: AttemptQuestion, isFlagged: boolean) =>
  question.isFlagged === isFlagged
    ? Option.none<AttemptQuestion>()
    : Option.some<AttemptQuestion>({ ...question, isFlagged })
