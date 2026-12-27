import type {
  GetChamberContactsEndpoint,
  CreateOfficeEndpoint,
  EditOfficeEndpoint,
  DeleteOfficeEndpoint,
  CheckOfficeEndpoint,
  CreateWebsiteEndpoint,
  EditWebsiteEndpoint,
  DeleteWebsiteEndpoint,
  CheckWebsiteEndpoint,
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
  apiAction(api => api.AdminContacts.CreateOffice(req))

export type CreateOfficeRequest = InferEndpointRequest<typeof CreateOfficeEndpoint>

export type CreateOfficeRes = Effect.Success<ReturnType<typeof createOffice>>

export type CreateOfficeError = Effect.Error<ReturnType<typeof createOffice>>

export const editOffice = (req: EditOfficeRequest) =>
  apiAction(api => api.AdminContacts.EditOffice(req))

export type EditOfficeRequest = InferEndpointRequest<typeof EditOfficeEndpoint>

export type EditOfficeRes = Effect.Success<ReturnType<typeof editOffice>>

export type EditOfficeError = Effect.Error<ReturnType<typeof editOffice>>

export const deleteOffice = (req: DeleteOfficeRequest) =>
  apiAction(api => api.AdminContacts.DeleteOffice(req))

export type DeleteOfficeRequest = InferEndpointRequest<typeof DeleteOfficeEndpoint>

export type DeleteOfficeRes = Effect.Success<ReturnType<typeof deleteOffice>>

export type DeleteOfficeError = Effect.Error<ReturnType<typeof deleteOffice>>

export const checkOffice = (req: CheckOfficeRequest) =>
  apiAction(api => api.AdminContacts.CheckOffice(req))

export type CheckOfficeRequest = InferEndpointRequest<typeof CheckOfficeEndpoint>

export type CheckOfficeRes = Effect.Success<ReturnType<typeof checkOffice>>

export type CheckOfficeError = Effect.Error<ReturnType<typeof checkOffice>>

export const createWebsite = (req: CreateWebsiteRequest) =>
  apiAction(api => api.AdminContacts.CreateWebsite(req))

export type CreateWebsiteRequest = InferEndpointRequest<typeof CreateWebsiteEndpoint>

export type CreateWebsiteRes = Effect.Success<ReturnType<typeof createWebsite>>

export type CreateWebsiteError = Effect.Error<ReturnType<typeof createWebsite>>

export const editWebsite = (req: EditWebsiteRequest) =>
  apiAction(api => api.AdminContacts.EditWebsite(req))

export type EditWebsiteRequest = InferEndpointRequest<typeof EditWebsiteEndpoint>

export type EditWebsiteRes = Effect.Success<ReturnType<typeof editWebsite>>

export type EditWebsiteError = Effect.Error<ReturnType<typeof editWebsite>>

export const deleteWebsite = (req: DeleteWebsiteRequest) =>
  apiAction(api => api.AdminContacts.DeleteWebsite(req))

export type DeleteWebsiteRequest = InferEndpointRequest<typeof DeleteWebsiteEndpoint>

export type DeleteWebsiteRes = Effect.Success<ReturnType<typeof deleteWebsite>>

export type DeleteWebsiteError = Effect.Error<ReturnType<typeof deleteWebsite>>

export const checkWebsite = (req: CheckWebsiteRequest) =>
  apiAction(api => api.AdminContacts.CheckWebsite(req))

export type CheckWebsiteRequest = InferEndpointRequest<typeof CheckWebsiteEndpoint>

export type CheckWebsiteRes = Effect.Success<ReturnType<typeof checkWebsite>>

export type CheckWebsiteError = Effect.Error<ReturnType<typeof checkWebsite>>

export const checkChamberContacts = (req: CheckChamberContactsRequest) =>
  apiAction(api => api.AdminContacts.CheckChamberContacts(req))

export type CheckChamberContactsRequest = InferEndpointRequest<typeof CheckChamberContactsEndpoint>

export type CheckChamberContactsRes = Effect.Success<ReturnType<typeof checkChamberContacts>>

export type CheckChamberContactsError = Effect.Error<ReturnType<typeof checkChamberContacts>>
