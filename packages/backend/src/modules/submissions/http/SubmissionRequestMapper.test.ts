import { expect, it } from '@effect/vitest'

import { unansweredExamFeedback } from '../domain/ExamFeedback.js'
import * as SubmissionRequestMapper from './SubmissionRequestMapper.js'

const unansweredDto = {
  declaredResult: null,
  difficulty: null,
  usefulness: null,
  npsScore: null,
  opinion: null,
  opinionQuoteConsent: false,
  suggestions: null,
}

it('reads null answers as unanswered and writes them back as null', () => {
  const read = SubmissionRequestMapper.fromExamFeedbackAnswersPayload(unansweredDto)

  expect(read).toEqual(unansweredExamFeedback)
})
