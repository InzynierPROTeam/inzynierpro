import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Percent, ratioToPercent } from '@inzpro/domain/common/percent'
import { calculateCompletionRatio } from '@inzpro/domain/common/progress'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  ExamSectionName,
  ExamSectionPosition,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  AttemptQuestionPosition,
  ExamActiveSeconds,
  ExamPauseCount,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Option, Schema } from 'effect'

import * as AttemptClockPolicy from './AttemptClockPolicy.js'
import type { FinishedAttempt } from './MockExamAttempt.js'

export const FrozenQuestion = Schema.Struct({
  position: AttemptQuestionPosition,
  section: ExamSectionPosition,
  questionId: WrittenQuestionId,
  questionRevisionId: QuestionRevisionId,
  isWithdrawn: Schema.Boolean,
  answer: Schema.Option(
    Schema.Struct({
      answerId: QuestionAnswerId,
      isCorrect: Schema.Boolean,
      answeredAt: DateTimeUtc,
    }),
  ),
})

export type FrozenQuestion = typeof FrozenQuestion.Type

export type AnswerSheet = {
  readonly blueprintPassThreshold: QuestionCount
  readonly sections: ReadonlyArray<{
    readonly position: ExamSectionPosition
    readonly name: ExamSectionName
  }>
  readonly questions: ReadonlyArray<FrozenQuestion>
}

export const MockExamResult = Schema.Struct({
  correct: QuestionCount,
  incorrect: QuestionCount,
  unanswered: QuestionCount,
  scored: QuestionCount,
  percent: Percent,
  passed: Schema.Option(Schema.Boolean),
  activeSeconds: ExamActiveSeconds,
  pauseCount: ExamPauseCount,
  pauseSeconds: ExamActiveSeconds,
  sections: Schema.Array(
    Schema.Struct({
      position: ExamSectionPosition,
      name: ExamSectionName,
      questionCount: QuestionCount,
      correct: QuestionCount,
    }),
  ),
})

export type MockExamResult = typeof MockExamResult.Type

export const passThresholdOf = (attempt: {
  readonly isRetry: boolean
  readonly blueprintPassThreshold: QuestionCount
  readonly questionCount: QuestionCount
}) => (attempt.isRetry ? attempt.questionCount : attempt.blueprintPassThreshold)

export const isAnsweredCorrectly = (question: FrozenQuestion) =>
  Option.exists(question.answer, answer => answer.isCorrect)

const countOf = (questions: ReadonlyArray<FrozenQuestion>) => QuestionCount.make(questions.length)

export const score = (attempt: FinishedAttempt, sheet: AnswerSheet): MockExamResult => {
  const scored = sheet.questions.filter(question => !question.isWithdrawn)
  const correct = scored.filter(isAnsweredCorrectly).length

  const passThreshold = passThresholdOf({
    isRetry: Option.isSome(attempt.retryOf),
    blueprintPassThreshold: sheet.blueprintPassThreshold,
    questionCount: countOf(sheet.questions),
  })

  return {
    correct: QuestionCount.make(correct),
    incorrect: QuestionCount.make(scored.length - correct),
    unanswered: countOf(scored.filter(question => Option.isNone(question.answer))),
    scored: countOf(scored),
    percent: ratioToPercent(calculateCompletionRatio(correct, scored.length)),
    passed:
      scored.length < sheet.questions.length
        ? Option.none()
        : Option.some(correct >= passThreshold),
    activeSeconds: AttemptClockPolicy.activeSecondsOf(attempt),
    ...AttemptClockPolicy.pausesOf(attempt),
    sections: sheet.sections.map(section => {
      const inSection = scored.filter(question => question.section === section.position)

      return {
        ...section,
        questionCount: countOf(inSection),
        correct: countOf(inSection.filter(isAnsweredCorrectly)),
      }
    }),
  }
}
