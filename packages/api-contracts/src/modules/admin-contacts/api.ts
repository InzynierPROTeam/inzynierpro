import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { ChamberRecordNotFound } from '~api-contracts/modules/admin-chambers/errors.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'

import {
  ChamberOwnerParams,
  OfficeParams,
  OfficePayload,
  WebsiteParams,
  WebsitePayload,
} from './requests.js'
import { CreatedOffice, CreatedWebsite, ManagedChamberContacts } from './responses.js'

const errors = [...staffOperationErrors, ChamberRecordNotFound]

export const GetChamberContactsEndpoint = HttpApiEndpoint.get(
  'GetChamberContacts',
  '/:ownerKind/:ownerId',
  {
    params: ChamberOwnerParams,
    success: ManagedChamberContacts,
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const CreateOfficeEndpoint = HttpApiEndpoint.post(
  'CreateOffice',
  '/:ownerKind/:ownerId/offices',
  {
    params: ChamberOwnerParams,
    payload: OfficePayload,
    success: CreatedOffice,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const CreateWebsiteEndpoint = HttpApiEndpoint.post(
  'CreateWebsite',
  '/:ownerKind/:ownerId/websites',
  {
    params: ChamberOwnerParams,
    payload: WebsitePayload,
    success: CreatedWebsite,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const CheckChamberContactsEndpoint = HttpApiEndpoint.post(
  'CheckChamberContacts',
  '/:ownerKind/:ownerId/check',
  {
    params: ChamberOwnerParams,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const EditOfficeEndpoint = HttpApiEndpoint.put('EditOffice', '/offices/:officeId', {
  params: OfficeParams,
  payload: OfficePayload,
  error: errors,
}).middleware(AccountWriteLimit)

export const DeleteOfficeEndpoint = HttpApiEndpoint.delete('DeleteOffice', '/offices/:officeId', {
  params: OfficeParams,
  error: errors,
}).middleware(AccountWriteLimit)

export const CheckOfficeEndpoint = HttpApiEndpoint.post('CheckOffice', '/offices/:officeId/check', {
  params: OfficeParams,
  error: errors,
}).middleware(AccountWriteLimit)

export const EditWebsiteEndpoint = HttpApiEndpoint.put('EditWebsite', '/websites/:websiteId', {
  params: WebsiteParams,
  payload: WebsitePayload,
  error: errors,
}).middleware(AccountWriteLimit)

export const DeleteWebsiteEndpoint = HttpApiEndpoint.delete(
  'DeleteWebsite',
  '/websites/:websiteId',
  {
    params: WebsiteParams,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const CheckWebsiteEndpoint = HttpApiEndpoint.post(
  'CheckWebsite',
  '/websites/:websiteId/check',
  {
    params: WebsiteParams,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const AdminContactsApi = HttpApiGroup.make('AdminContacts')
  .add(GetChamberContactsEndpoint)
  .add(CreateOfficeEndpoint)
  .add(CreateWebsiteEndpoint)
  .add(CheckChamberContactsEndpoint)
  .add(EditOfficeEndpoint)
  .add(DeleteOfficeEndpoint)
  .add(CheckOfficeEndpoint)
  .add(EditWebsiteEndpoint)
  .add(DeleteWebsiteEndpoint)
  .add(CheckWebsiteEndpoint)
  .middleware(Authentication)
  .prefix('/admin/chambers/contacts')
