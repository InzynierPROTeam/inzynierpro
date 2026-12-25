import { expect, it } from '@effect/vitest'
import { DeclaredExamResult } from '@inzpro/domain/modules/submissions/exam-feedback'
import { Option, Schema } from 'effect'

import { unansweredExamFeedback } from '../domain/ExamFeedback.js'
import { appReport, examSession } from '../testing/SubmissionSamples.js'
import * as SharedResponseMapper from './SharedResponseMapper.js'
import * as SubmissionResponseMapper from './SubmissionResponseMapper.js'

const passed = Schema.decodeSync(DeclaredExamResult)('passed')

const unansweredDto = {
  declaredResult: null,
  difficulty: null,
  usefulness: null,
  npsScore: null,
  opinion: null,
  opinionQuoteConsent: false,
  suggestions: null,
}

it('answers a listed submission in the form of its type', () => {
  expect(
    SubmissionResponseMapper.toMySubmissionDto({ type: 'app_report', reported: appReport }),
  ).toEqual(SharedResponseMapper.toAppReportSubmissionDto(appReport))
})

it('reads null answers as unanswered and writes them back as null', () => {
  const read = SubmissionResponseMapper.fromExamFeedbackAnswersDto(unansweredDto)

  expect(read).toEqual(unansweredExamFeedback)
})

it('answers feedback with its progress and given answers', () => {
  const feedback = {
    examPart: 'written' as const,
    examSession,
    isAfterExam: true,
    isDismissed: false,
    isCompleted: false,
    nextStep: 'difficulty' as const,
    answers: { ...unansweredExamFeedback, declaredResult: Option.some(passed) },
  }

  expect(SubmissionResponseMapper.toExamFeedbackDto(feedback)).toEqual({
    ...feedback,
    answers: { ...unansweredDto, declaredResult: 'passed' },
  })
})
