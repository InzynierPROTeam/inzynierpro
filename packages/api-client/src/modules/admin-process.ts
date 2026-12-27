import type {
  GetChamberProcessEndpoint,
  CreateProcessStageEndpoint,
  EditProcessStageEndpoint,
  CheckProcessStageEndpoint,
  SaveStageDateEndpoint,
  DeleteStageDateEndpoint,
  CheckStageDateEndpoint,
  CreateChecklistItemEndpoint,
  EditChecklistItemEndpoint,
  CheckChecklistItemEndpoint,
} from '@inzpro/api-contracts/modules/admin-process/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getChamberProcess = (req: GetChamberProcessRequest) =>
  apiAction(api => api.AdminProcess.GetChamberProcess(req))

export type GetChamberProcessRequest = InferEndpointRequest<typeof GetChamberProcessEndpoint>

export type GetChamberProcessRes = Effect.Success<ReturnType<typeof getChamberProcess>>

export type GetChamberProcessError = Effect.Error<ReturnType<typeof getChamberProcess>>

export const createProcessStage = (req: CreateProcessStageRequest) =>
  apiAction(api => api.AdminProcess.CreateProcessStage(req))

export type CreateProcessStageRequest = InferEndpointRequest<typeof CreateProcessStageEndpoint>

export type CreateProcessStageRes = Effect.Success<ReturnType<typeof createProcessStage>>

export type CreateProcessStageError = Effect.Error<ReturnType<typeof createProcessStage>>

export const editProcessStage = (req: EditProcessStageRequest) =>
  apiAction(api => api.AdminProcess.EditProcessStage(req))

export type EditProcessStageRequest = InferEndpointRequest<typeof EditProcessStageEndpoint>

export type EditProcessStageRes = Effect.Success<ReturnType<typeof editProcessStage>>

export type EditProcessStageError = Effect.Error<ReturnType<typeof editProcessStage>>

export const checkProcessStage = (req: CheckProcessStageRequest) =>
  apiAction(api => api.AdminProcess.CheckProcessStage(req))

export type CheckProcessStageRequest = InferEndpointRequest<typeof CheckProcessStageEndpoint>

export type CheckProcessStageRes = Effect.Success<ReturnType<typeof checkProcessStage>>

export type CheckProcessStageError = Effect.Error<ReturnType<typeof checkProcessStage>>

export const saveStageDate = (req: SaveStageDateRequest) =>
  apiAction(api => api.AdminProcess.SaveStageDate(req))

export type SaveStageDateRequest = InferEndpointRequest<typeof SaveStageDateEndpoint>

export type SaveStageDateRes = Effect.Success<ReturnType<typeof saveStageDate>>

export type SaveStageDateError = Effect.Error<ReturnType<typeof saveStageDate>>

export const deleteStageDate = (req: DeleteStageDateRequest) =>
  apiAction(api => api.AdminProcess.DeleteStageDate(req))

export type DeleteStageDateRequest = InferEndpointRequest<typeof DeleteStageDateEndpoint>

export type DeleteStageDateRes = Effect.Success<ReturnType<typeof deleteStageDate>>

export type DeleteStageDateError = Effect.Error<ReturnType<typeof deleteStageDate>>

export const checkStageDate = (req: CheckStageDateRequest) =>
  apiAction(api => api.AdminProcess.CheckStageDate(req))

export type CheckStageDateRequest = InferEndpointRequest<typeof CheckStageDateEndpoint>

export type CheckStageDateRes = Effect.Success<ReturnType<typeof checkStageDate>>

export type CheckStageDateError = Effect.Error<ReturnType<typeof checkStageDate>>

export const createChecklistItem = (req: CreateChecklistItemRequest) =>
  apiAction(api => api.AdminProcess.CreateChecklistItem(req))

export type CreateChecklistItemRequest = InferEndpointRequest<typeof CreateChecklistItemEndpoint>

export type CreateChecklistItemRes = Effect.Success<ReturnType<typeof createChecklistItem>>

export type CreateChecklistItemError = Effect.Error<ReturnType<typeof createChecklistItem>>

export const editChecklistItem = (req: EditChecklistItemRequest) =>
  apiAction(api => api.AdminProcess.EditChecklistItem(req))

export type EditChecklistItemRequest = InferEndpointRequest<typeof EditChecklistItemEndpoint>

export type EditChecklistItemRes = Effect.Success<ReturnType<typeof editChecklistItem>>

export type EditChecklistItemError = Effect.Error<ReturnType<typeof editChecklistItem>>

export const checkChecklistItem = (req: CheckChecklistItemRequest) =>
  apiAction(api => api.AdminProcess.CheckChecklistItem(req))

export type CheckChecklistItemRequest = InferEndpointRequest<typeof CheckChecklistItemEndpoint>

export type CheckChecklistItemRes = Effect.Success<ReturnType<typeof checkChecklistItem>>

export type CheckChecklistItemError = Effect.Error<ReturnType<typeof checkChecklistItem>>
