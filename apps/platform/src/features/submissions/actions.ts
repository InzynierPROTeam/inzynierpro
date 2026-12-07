import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  dismissExamFeedback,
  type DismissExamFeedbackRequest,
  reportQuestion,
  type ReportQuestionRequest,
  saveExamFeedback,
  type SaveExamFeedbackRequest,
  submitAppReport,
  type SubmitAppReportRequest,
  submitRecalledQuestionSet,
  type SubmitRecalledQuestionSetRequest,
} from '@inzpro/api-client/modules/submissions'
import { apiHttpClient } from '~platform/lib/api-client'

export const sendQuestionReport = (req: ReportQuestionRequest) =>
  runApi(reportQuestion(req), apiHttpClient)

export const sendRecalledQuestionSet = (req: SubmitRecalledQuestionSetRequest) =>
  runApi(submitRecalledQuestionSet(req), apiHttpClient)

export const sendAppReport = (req: SubmitAppReportRequest) =>
  runApi(submitAppReport(req), apiHttpClient)

export const sendExamFeedback = (req: SaveExamFeedbackRequest) =>
  runApi(saveExamFeedback(req), apiHttpClient)

export const sendExamFeedbackDismissal = (req: DismissExamFeedbackRequest) =>
  runApi(dismissExamFeedback(req), apiHttpClient)
