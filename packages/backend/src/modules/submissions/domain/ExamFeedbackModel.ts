import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import {
  DeclaredExamResult,
  ExamDifficulty,
  ExamFeedbackOpinion,
  ExamFeedbackStep,
  ExamFeedbackSuggestions,
  NpsScore,
  PlatformUsefulness,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { type DateTime, Option, Schema } from 'effect'
import type { ExamSessionSummary } from '~backend/modules/exam-calendar/domain/ExamSessionModel.js'

export const ExamFeedbackAnswers = Schema.Struct({
  declaredResult: Schema.Option(DeclaredExamResult),
  difficulty: Schema.Option(ExamDifficulty),
  usefulness: Schema.Option(PlatformUsefulness),
  npsScore: Schema.Option(NpsScore),
  opinion: Schema.Option(ExamFeedbackOpinion),
  opinionQuoteConsent: Schema.Boolean,
  suggestions: Schema.Option(ExamFeedbackSuggestions),
})

export type ExamFeedbackAnswers = typeof ExamFeedbackAnswers.Type

export const unansweredExamFeedback: ExamFeedbackAnswers = {
  declaredResult: Option.none(),
  difficulty: Option.none(),
  usefulness: Option.none(),
  npsScore: Option.none(),
  opinion: Option.none(),
  opinionQuoteConsent: false,
  suggestions: Option.none(),
}

export const ExamFeedbackRecord = Schema.Struct({
  examSessionId: ExamSessionId,
  examPart: ExamPart,
  answers: ExamFeedbackAnswers,
  nextStep: ExamFeedbackStep,
  isCompleted: Schema.Boolean,
  isDismissed: Schema.Boolean,
})

export type ExamFeedbackRecord = typeof ExamFeedbackRecord.Type

export type ExamFeedbackProgress = {
  readonly nextStep: ExamFeedbackStep
  readonly completedAt: Option.Option<DateTime.Utc>
}

export type ExamFeedback = {
  readonly examPart: ExamPart
  readonly examSession: ExamSessionSummary
  readonly isAfterExam: boolean
  readonly isDismissed: boolean
  readonly isCompleted: boolean
  readonly nextStep: ExamFeedbackStep
  readonly answers: ExamFeedbackAnswers
}
