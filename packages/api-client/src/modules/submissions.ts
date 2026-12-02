import type {
  GetMySubmissionsEndpoint,
  ReportQuestionEndpoint,
  SubmitRecalledQuestionSetEndpoint,
} from '@inzpro/api-contracts/modules/submissions/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const reportQuestion = (req: ReportQuestionRequest) =>
  apiAction(api => api.Submissions.ReportQuestion(req))

export type ReportQuestionRequest = InferEndpointRequest<typeof ReportQuestionEndpoint>

export type ReportQuestionRes = Effect.Success<ReturnType<typeof reportQuestion>>

export type ReportQuestionError = Effect.Error<ReturnType<typeof reportQuestion>>

export const submitRecalledQuestionSet = (req: SubmitRecalledQuestionSetRequest) =>
  apiAction(api => api.Submissions.SubmitRecalledQuestionSet(req))

export type SubmitRecalledQuestionSetRequest = InferEndpointRequest<
  typeof SubmitRecalledQuestionSetEndpoint
>

export type SubmitRecalledQuestionSetRes = Effect.Success<
  ReturnType<typeof submitRecalledQuestionSet>
>

export type SubmitRecalledQuestionSetError = Effect.Error<
  ReturnType<typeof submitRecalledQuestionSet>
>

export const getMySubmissions = (req: GetMySubmissionsRequest) =>
  apiAction(api => api.Submissions.GetMySubmissions(req))

export type GetMySubmissionsRequest = InferEndpointRequest<typeof GetMySubmissionsEndpoint>

export type GetMySubmissionsRes = Effect.Success<ReturnType<typeof getMySubmissions>>

export type GetMySubmissionsError = Effect.Error<ReturnType<typeof getMySubmissions>>
