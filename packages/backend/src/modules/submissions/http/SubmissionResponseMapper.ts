import type {
  ExamFeedback as ExamFeedbackDto,
  MySubmission,
} from '@inzpro/api-contracts/modules/submissions/responses'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { Match, Option } from 'effect'

import type { ExamFeedback } from '../domain/ExamFeedback.js'
import type { ReportedSubmission } from '../domain/Submission.js'
import * as SharedResponseMapper from './SharedResponseMapper.js'

export const toMySubmissionResponse = Match.type<ReportedSubmission>().pipe(
  Match.withReturnType<MySubmission>(),
  Match.discriminators('type')({
    [questionReportSubmission]: submission =>
      SharedResponseMapper.toQuestionReportSubmissionResponse(submission.reported),
    [recalledQuestionSetSubmission]: submission =>
      SharedResponseMapper.toRecalledQuestionSetSubmissionResponse(submission.reported),
    [appReportSubmission]: submission =>
      SharedResponseMapper.toAppReportSubmissionResponse(submission.reported),
  }),
  Match.exhaustive,
)

export const toExamFeedbackResponse = ({
  examPart,
  examSession,
  isAfterExam,
  isDismissed,
  isCompleted,
  nextStep,
  answers,
}: ExamFeedback): ExamFeedbackDto => ({
  examPart,
  examSession,
  isAfterExam,
  isDismissed,
  isCompleted,
  nextStep,
  answers: {
    declaredResult: Option.getOrNull(answers.declaredResult),
    difficulty: Option.getOrNull(answers.difficulty),
    usefulness: Option.getOrNull(answers.usefulness),
    npsScore: Option.getOrNull(answers.npsScore),
    opinion: Option.getOrNull(answers.opinion),
    opinionQuoteConsent: answers.opinionQuoteConsent,
    suggestions: Option.getOrNull(answers.suggestions),
  },
})
