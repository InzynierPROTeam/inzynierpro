import type {
  CheckDistrictChamberEndpoint,
  CheckExamSessionEndpoint,
  CreateDistrictChamberEndpoint,
  CreateExamSessionEndpoint,
  DeleteDistrictChamberEndpoint,
  DeleteExamSessionEndpoint,
  EditDistrictChamberEndpoint,
  EditExamSessionEndpoint,
  GetManagedChambersEndpoint,
} from '@inzpro/api-contracts/modules/admin-chambers/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getManagedChambers = (req: GetManagedChambersRequest = {}) =>
  apiAction(api => api.AdminChambers.GetManagedChambers(req))

export type GetManagedChambersRequest = InferEndpointRequest<typeof GetManagedChambersEndpoint>

export type GetManagedChambersRes = Effect.Success<ReturnType<typeof getManagedChambers>>

export type GetManagedChambersError = Effect.Error<ReturnType<typeof getManagedChambers>>

export const createExamSession = (req: CreateExamSessionRequest) =>
  apiAction(api => api.AdminChambers.CreateExamSession(req))

export type CreateExamSessionRequest = InferEndpointRequest<typeof CreateExamSessionEndpoint>

export type CreateExamSessionRes = Effect.Success<ReturnType<typeof createExamSession>>

export type CreateExamSessionError = Effect.Error<ReturnType<typeof createExamSession>>

export const editExamSession = (req: EditExamSessionRequest) =>
  apiAction(api => api.AdminExamDates.EditExamSession(req))

export type EditExamSessionRequest = InferEndpointRequest<typeof EditExamSessionEndpoint>

export type EditExamSessionRes = Effect.Success<ReturnType<typeof editExamSession>>

export type EditExamSessionError = Effect.Error<ReturnType<typeof editExamSession>>

export const deleteExamSession = (req: DeleteExamSessionRequest) =>
  apiAction(api => api.AdminChambers.DeleteExamSession(req))

export type DeleteExamSessionRequest = InferEndpointRequest<typeof DeleteExamSessionEndpoint>

export type DeleteExamSessionRes = Effect.Success<ReturnType<typeof deleteExamSession>>

export type DeleteExamSessionError = Effect.Error<ReturnType<typeof deleteExamSession>>

export const createDistrictChamber = (req: CreateDistrictChamberRequest) =>
  apiAction(api => api.AdminChambers.CreateDistrictChamber(req))

export type CreateDistrictChamberRequest = InferEndpointRequest<
  typeof CreateDistrictChamberEndpoint
>

export type CreateDistrictChamberRes = Effect.Success<ReturnType<typeof createDistrictChamber>>

export type CreateDistrictChamberError = Effect.Error<ReturnType<typeof createDistrictChamber>>

export const editDistrictChamber = (req: EditDistrictChamberRequest) =>
  apiAction(api => api.AdminChambers.EditDistrictChamber(req))

export type EditDistrictChamberRequest = InferEndpointRequest<typeof EditDistrictChamberEndpoint>

export type EditDistrictChamberRes = Effect.Success<ReturnType<typeof editDistrictChamber>>

export type EditDistrictChamberError = Effect.Error<ReturnType<typeof editDistrictChamber>>

export const deleteDistrictChamber = (req: DeleteDistrictChamberRequest) =>
  apiAction(api => api.AdminChambers.DeleteDistrictChamber(req))

export type DeleteDistrictChamberRequest = InferEndpointRequest<
  typeof DeleteDistrictChamberEndpoint
>

export type DeleteDistrictChamberRes = Effect.Success<ReturnType<typeof deleteDistrictChamber>>

export type DeleteDistrictChamberError = Effect.Error<ReturnType<typeof deleteDistrictChamber>>

export const checkExamSession = (req: CheckExamSessionRequest) =>
  apiAction(api => api.AdminChambers.CheckExamSession(req))

export type CheckExamSessionRequest = InferEndpointRequest<typeof CheckExamSessionEndpoint>

export type CheckExamSessionRes = Effect.Success<ReturnType<typeof checkExamSession>>

export type CheckExamSessionError = Effect.Error<ReturnType<typeof checkExamSession>>

export const checkDistrictChamber = (req: CheckDistrictChamberRequest) =>
  apiAction(api => api.AdminChambers.CheckDistrictChamber(req))

export type CheckDistrictChamberRequest = InferEndpointRequest<typeof CheckDistrictChamberEndpoint>

export type CheckDistrictChamberRes = Effect.Success<ReturnType<typeof checkDistrictChamber>>

export type CheckDistrictChamberError = Effect.Error<ReturnType<typeof checkDistrictChamber>>
