import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  reportQuestion,
  type ReportQuestionRequest,
  submitRecalledQuestionSet,
  type SubmitRecalledQuestionSetRequest,
} from '@inzpro/api-client/modules/submissions'
import { apiHttpClient } from '~platform/lib/api-client'

export const sendQuestionReport = (req: ReportQuestionRequest) =>
  runApi(reportQuestion(req), apiHttpClient)

export const sendRecalledQuestionSet = (req: SubmitRecalledQuestionSetRequest) =>
  runApi(submitRecalledQuestionSet(req), apiHttpClient)
