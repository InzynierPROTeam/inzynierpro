import type { ExamFeedbackAnswers as ExamFeedbackAnswersDto } from '@inzpro/api-contracts/modules/submissions/requests'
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

import type { ExamFeedback, ExamFeedbackAnswers } from '../domain/ExamFeedback.js'
import type { ReportedSubmission } from '../domain/Submission.js'
import * as SharedResponseMapper from './SharedResponseMapper.js'

export const toMySubmissionDto = Match.type<ReportedSubmission>().pipe(
  Match.withReturnType<MySubmission>(),
  Match.discriminators('type')({
    [questionReportSubmission]: submission =>
      SharedResponseMapper.toQuestionReportSubmissionDto(submission.reported),
    [recalledQuestionSetSubmission]: submission =>
      SharedResponseMapper.toRecalledQuestionSetSubmissionDto(submission.reported),
    [appReportSubmission]: submission =>
      SharedResponseMapper.toAppReportSubmissionDto(submission.reported),
  }),
  Match.exhaustive,
)

export const fromExamFeedbackAnswersDto = (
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

export const toExamFeedbackDto = ({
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
