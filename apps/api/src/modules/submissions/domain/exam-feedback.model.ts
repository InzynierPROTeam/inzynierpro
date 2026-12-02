import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import {
  DeclaredExamResult,
  ExamDifficulty,
  ExamFeedbackOpinion,
  ExamFeedbackSuggestions,
  NpsScore,
  PlatformUsefulness,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { Option, Schema } from 'effect'
import type { ExamSessionSummary } from '~api/modules/exam-calendar/domain/exam-session.model.js'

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
  isDismissed: Schema.Boolean,
})

export type ExamFeedbackRecord = typeof ExamFeedbackRecord.Type

export type ExamFeedback = {
  readonly examPart: ExamPart
  readonly examSession: ExamSessionSummary
  readonly isAfterExam: boolean
  readonly isDismissed: boolean
  readonly answers: ExamFeedbackAnswers
}
