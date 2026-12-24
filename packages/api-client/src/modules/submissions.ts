import type {
  DismissExamFeedbackEndpoint,
  GetExamFeedbackEndpoint,
  GetMySubmissionsEndpoint,
  ReportQuestionEndpoint,
  SaveExamFeedbackEndpoint,
  SubmitAppReportEndpoint,
  SubmitRecalledQuestionSetEndpoint,
} from '@inzpro/api-contracts/modules/submissions/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const reportQuestion = (req: ReportQuestionRequest) =>
  apiAction(api => api.SubmissionIntake.ReportQuestion(req))

export type ReportQuestionRequest = InferEndpointRequest<typeof ReportQuestionEndpoint>

export type ReportQuestionRes = Effect.Success<ReturnType<typeof reportQuestion>>

export type ReportQuestionError = Effect.Error<ReturnType<typeof reportQuestion>>

export const submitRecalledQuestionSet = (req: SubmitRecalledQuestionSetRequest) =>
  apiAction(api => api.SubmissionIntake.SubmitRecalledQuestionSet(req))

export type SubmitRecalledQuestionSetRequest = InferEndpointRequest<
  typeof SubmitRecalledQuestionSetEndpoint
>

export type SubmitRecalledQuestionSetRes = Effect.Success<
  ReturnType<typeof submitRecalledQuestionSet>
>

export type SubmitRecalledQuestionSetError = Effect.Error<
  ReturnType<typeof submitRecalledQuestionSet>
>

export const submitAppReport = (req: SubmitAppReportRequest) =>
  apiAction(api => api.SubmissionIntake.SubmitAppReport(req))

export type SubmitAppReportRequest = InferEndpointRequest<typeof SubmitAppReportEndpoint>

export type SubmitAppReportRes = Effect.Success<ReturnType<typeof submitAppReport>>

export type SubmitAppReportError = Effect.Error<ReturnType<typeof submitAppReport>>

export const getMySubmissions = (req: GetMySubmissionsRequest) =>
  apiAction(api => api.Submissions.GetMySubmissions(req))

export type GetMySubmissionsRequest = InferEndpointRequest<typeof GetMySubmissionsEndpoint>

export type GetMySubmissionsRes = Effect.Success<ReturnType<typeof getMySubmissions>>

export type GetMySubmissionsError = Effect.Error<ReturnType<typeof getMySubmissions>>

export const getExamFeedback = (req: GetExamFeedbackRequest) =>
  apiAction(api => api.Submissions.GetExamFeedback(req))

export type GetExamFeedbackRequest = InferEndpointRequest<typeof GetExamFeedbackEndpoint>

export type GetExamFeedbackRes = Effect.Success<ReturnType<typeof getExamFeedback>>

export type GetExamFeedbackError = Effect.Error<ReturnType<typeof getExamFeedback>>

export const saveExamFeedback = (req: SaveExamFeedbackRequest) =>
  apiAction(api => api.Submissions.SaveExamFeedback(req))

export type SaveExamFeedbackRequest = InferEndpointRequest<typeof SaveExamFeedbackEndpoint>

export type SaveExamFeedbackRes = Effect.Success<ReturnType<typeof saveExamFeedback>>

export type SaveExamFeedbackError = Effect.Error<ReturnType<typeof saveExamFeedback>>

export const dismissExamFeedback = (req: DismissExamFeedbackRequest) =>
  apiAction(api => api.Submissions.DismissExamFeedback(req))

export type DismissExamFeedbackRequest = InferEndpointRequest<typeof DismissExamFeedbackEndpoint>

export type DismissExamFeedbackRes = Effect.Success<ReturnType<typeof dismissExamFeedback>>

export type DismissExamFeedbackError = Effect.Error<ReturnType<typeof dismissExamFeedback>>
