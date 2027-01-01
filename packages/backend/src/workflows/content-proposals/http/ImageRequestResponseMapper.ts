import { Option } from 'effect'
import type { ImageRequest } from '~backend/modules/learning-content/public.js'

export const toImageRequestResponse = (request: typeof ImageRequest.Type) => ({
  ...request,
  decisionReason: Option.getOrNull(request.decisionReason),
  assetId: Option.getOrNull(request.assetId),
  draftId: Option.getOrNull(request.draftId),
})
