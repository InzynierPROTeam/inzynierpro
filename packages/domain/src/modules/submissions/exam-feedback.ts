import { Schema } from 'effect'

export const passedExamResult = 'passed'
export const failedExamResult = 'failed'
export const pendingExamResult = 'pending'

export const declaredExamResultValues = [
  passedExamResult,
  failedExamResult,
  pendingExamResult,
] as const

export const DeclaredExamResult = Schema.Literals(declaredExamResultValues)

export type DeclaredExamResult = typeof DeclaredExamResult.Type

export const minExamFeedbackRating = 1
export const maxExamFeedbackRating = 5

const examFeedbackRating = Schema.Int.check(
  Schema.isBetween({ minimum: minExamFeedbackRating, maximum: maxExamFeedbackRating }),
)

export const ExamDifficulty = examFeedbackRating.pipe(Schema.brand('ExamDifficulty'))

export type ExamDifficulty = typeof ExamDifficulty.Type

export const PlatformUsefulness = examFeedbackRating.pipe(Schema.brand('PlatformUsefulness'))

export type PlatformUsefulness = typeof PlatformUsefulness.Type

export const minNpsScore = 0
export const maxNpsScore = 10

export const NpsScore = Schema.Int.check(
  Schema.isBetween({ minimum: minNpsScore, maximum: maxNpsScore }),
).pipe(Schema.brand('NpsScore'))

export type NpsScore = typeof NpsScore.Type

export const examFeedbackTextMaxLength = 2000

const examFeedbackText = Schema.String.check(
  Schema.isMaxLength(examFeedbackTextMaxLength),
  Schema.isPattern(/\S/),
)

export const ExamFeedbackOpinion = examFeedbackText.pipe(Schema.brand('ExamFeedbackOpinion'))

export type ExamFeedbackOpinion = typeof ExamFeedbackOpinion.Type

export const ExamFeedbackSuggestions = examFeedbackText.pipe(
  Schema.brand('ExamFeedbackSuggestions'),
)

export type ExamFeedbackSuggestions = typeof ExamFeedbackSuggestions.Type

export const resultExamFeedbackStep = 'result'
export const difficultyExamFeedbackStep = 'difficulty'
export const usefulnessExamFeedbackStep = 'usefulness'
export const npsExamFeedbackStep = 'nps'
export const opinionExamFeedbackStep = 'opinion'

export const examFeedbackStepValues = [
  resultExamFeedbackStep,
  difficultyExamFeedbackStep,
  usefulnessExamFeedbackStep,
  npsExamFeedbackStep,
  opinionExamFeedbackStep,
] as const

export const ExamFeedbackStep = Schema.Literals(examFeedbackStepValues)

export type ExamFeedbackStep = typeof ExamFeedbackStep.Type
