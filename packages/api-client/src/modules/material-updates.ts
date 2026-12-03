import type {
  GetChangedOralQuestionsEndpoint,
  GetChangedWrittenQuestionsEndpoint,
} from '@inzpro/api-contracts/modules/material-updates/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getChangedWrittenQuestions = (req: GetChangedWrittenQuestionsRequest) =>
  apiAction(api => api.MaterialUpdates.GetChangedWrittenQuestions(req))

export type GetChangedWrittenQuestionsRequest = InferEndpointRequest<
  typeof GetChangedWrittenQuestionsEndpoint
>

export type GetChangedWrittenQuestionsRes = Effect.Success<
  ReturnType<typeof getChangedWrittenQuestions>
>

export type GetChangedWrittenQuestionsError = Effect.Error<
  ReturnType<typeof getChangedWrittenQuestions>
>

export const getChangedOralQuestions = (req: GetChangedOralQuestionsRequest) =>
  apiAction(api => api.MaterialUpdates.GetChangedOralQuestions(req))

export type GetChangedOralQuestionsRequest = InferEndpointRequest<
  typeof GetChangedOralQuestionsEndpoint
>

export type GetChangedOralQuestionsRes = Effect.Success<ReturnType<typeof getChangedOralQuestions>>

export type GetChangedOralQuestionsError = Effect.Error<ReturnType<typeof getChangedOralQuestions>>
