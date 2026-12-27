import type {
  GetChamberContactsEndpoint,
  CreateChamberOfficeEndpoint,
  EditChamberOfficeEndpoint,
  DeleteChamberOfficeEndpoint,
  CheckChamberOfficeEndpoint,
  CreateChamberWebsiteEndpoint,
  EditChamberWebsiteEndpoint,
  DeleteChamberWebsiteEndpoint,
  CheckChamberWebsiteEndpoint,
  CheckChamberContactsEndpoint,
} from '@inzpro/api-contracts/modules/admin-contacts/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getChamberContacts = (req: GetChamberContactsRequest) =>
  apiAction(api => api.AdminContacts.GetChamberContacts(req))

export type GetChamberContactsRequest = InferEndpointRequest<typeof GetChamberContactsEndpoint>

export type GetChamberContactsRes = Effect.Success<ReturnType<typeof getChamberContacts>>

export type GetChamberContactsError = Effect.Error<ReturnType<typeof getChamberContacts>>

export const createOffice = (req: CreateOfficeRequest) =>
  apiAction(api => api.AdminContacts.CreateChamberOffice(req))

export type CreateOfficeRequest = InferEndpointRequest<typeof CreateChamberOfficeEndpoint>

export type CreateOfficeRes = Effect.Success<ReturnType<typeof createOffice>>

export type CreateOfficeError = Effect.Error<ReturnType<typeof createOffice>>

export const editOffice = (req: EditOfficeRequest) =>
  apiAction(api => api.AdminContacts.EditChamberOffice(req))

export type EditOfficeRequest = InferEndpointRequest<typeof EditChamberOfficeEndpoint>

export type EditOfficeRes = Effect.Success<ReturnType<typeof editOffice>>

export type EditOfficeError = Effect.Error<ReturnType<typeof editOffice>>

export const deleteOffice = (req: DeleteOfficeRequest) =>
  apiAction(api => api.AdminContacts.DeleteChamberOffice(req))

export type DeleteOfficeRequest = InferEndpointRequest<typeof DeleteChamberOfficeEndpoint>

export type DeleteOfficeRes = Effect.Success<ReturnType<typeof deleteOffice>>

export type DeleteOfficeError = Effect.Error<ReturnType<typeof deleteOffice>>

export const checkOffice = (req: CheckOfficeRequest) =>
  apiAction(api => api.AdminContacts.CheckChamberOffice(req))

export type CheckOfficeRequest = InferEndpointRequest<typeof CheckChamberOfficeEndpoint>

export type CheckOfficeRes = Effect.Success<ReturnType<typeof checkOffice>>

export type CheckOfficeError = Effect.Error<ReturnType<typeof checkOffice>>

export const createWebsite = (req: CreateWebsiteRequest) =>
  apiAction(api => api.AdminContacts.CreateChamberWebsite(req))

export type CreateWebsiteRequest = InferEndpointRequest<typeof CreateChamberWebsiteEndpoint>

export type CreateWebsiteRes = Effect.Success<ReturnType<typeof createWebsite>>

export type CreateWebsiteError = Effect.Error<ReturnType<typeof createWebsite>>

export const editWebsite = (req: EditWebsiteRequest) =>
  apiAction(api => api.AdminContacts.EditChamberWebsite(req))

export type EditWebsiteRequest = InferEndpointRequest<typeof EditChamberWebsiteEndpoint>

export type EditWebsiteRes = Effect.Success<ReturnType<typeof editWebsite>>

export type EditWebsiteError = Effect.Error<ReturnType<typeof editWebsite>>

export const deleteWebsite = (req: DeleteWebsiteRequest) =>
  apiAction(api => api.AdminContacts.DeleteChamberWebsite(req))

export type DeleteWebsiteRequest = InferEndpointRequest<typeof DeleteChamberWebsiteEndpoint>

export type DeleteWebsiteRes = Effect.Success<ReturnType<typeof deleteWebsite>>

export type DeleteWebsiteError = Effect.Error<ReturnType<typeof deleteWebsite>>

export const checkWebsite = (req: CheckWebsiteRequest) =>
  apiAction(api => api.AdminContacts.CheckChamberWebsite(req))

export type CheckWebsiteRequest = InferEndpointRequest<typeof CheckChamberWebsiteEndpoint>

export type CheckWebsiteRes = Effect.Success<ReturnType<typeof checkWebsite>>

export type CheckWebsiteError = Effect.Error<ReturnType<typeof checkWebsite>>

export const checkChamberContacts = (req: CheckChamberContactsRequest) =>
  apiAction(api => api.AdminContacts.CheckChamberContacts(req))

export type CheckChamberContactsRequest = InferEndpointRequest<typeof CheckChamberContactsEndpoint>

export type CheckChamberContactsRes = Effect.Success<ReturnType<typeof checkChamberContacts>>

export type CheckChamberContactsError = Effect.Error<ReturnType<typeof checkChamberContacts>>
