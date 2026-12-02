import { runApi } from '@inzpro/api-client/lib/run-api'
import { reportQuestion, type ReportQuestionRequest } from '@inzpro/api-client/modules/submissions'
import { apiHttpClient } from '~platform/lib/api-client'

export const sendQuestionReport = (req: ReportQuestionRequest) =>
  runApi(reportQuestion(req), apiHttpClient)
