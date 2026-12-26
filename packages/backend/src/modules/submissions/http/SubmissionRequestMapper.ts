import type { ExamFeedbackAnswers as ExamFeedbackAnswersDto } from '@inzpro/api-contracts/modules/submissions/requests'
import { Option } from 'effect'

import type { ExamFeedbackAnswers } from '../domain/ExamFeedback.js'

export const fromExamFeedbackAnswersPayload = (
  answers: ExamFeedbackAnswersDto,
): ExamFeedbackAnswers => ({
  declaredResult: Option.fromNullOr(answers.declaredResult),
  difficulty: Option.fromNullOr(answers.difficulty),
  usefulness: Option.fromNullOr(answers.usefulness),
  npsScore: Option.fromNullOr(answers.npsScore),
  opinion: Option.fromNullOr(answers.opinion),
  opinionQuoteConsent: answers.opinionQuoteConsent,
  suggestions: Option.fromNullOr(answers.suggestions),
})
