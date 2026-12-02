import type { GetProcessGuideEndpoint } from '@inzpro/api-contracts/modules/qualification-process/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getProcessGuide = (req: GetProcessGuideRequest) =>
  apiAction(api => api.QualificationProcess.GetProcessGuide(req))

export type GetProcessGuideRequest = InferEndpointRequest<typeof GetProcessGuideEndpoint>

export type GetProcessGuideRes = Effect.Success<ReturnType<typeof getProcessGuide>>

export type GetProcessGuideError = Effect.Error<ReturnType<typeof getProcessGuide>>
