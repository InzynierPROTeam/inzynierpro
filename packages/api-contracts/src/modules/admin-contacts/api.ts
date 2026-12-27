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

export const CreateChamberOfficeEndpoint = HttpApiEndpoint.post(
  'CreateChamberOffice',
  '/:ownerKind/:ownerId/offices',
  {
    params: ChamberOwnerParams,
    payload: OfficePayload,
    success: CreatedOffice,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const CreateChamberWebsiteEndpoint = HttpApiEndpoint.post(
  'CreateChamberWebsite',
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

export const EditChamberOfficeEndpoint = HttpApiEndpoint.put(
  'EditChamberOffice',
  '/offices/:officeId',
  {
    params: OfficeParams,
    payload: OfficePayload,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const DeleteChamberOfficeEndpoint = HttpApiEndpoint.delete(
  'DeleteChamberOffice',
  '/offices/:officeId',
  {
    params: OfficeParams,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const CheckChamberOfficeEndpoint = HttpApiEndpoint.post(
  'CheckChamberOffice',
  '/offices/:officeId/check',
  {
    params: OfficeParams,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const EditChamberWebsiteEndpoint = HttpApiEndpoint.put(
  'EditChamberWebsite',
  '/websites/:websiteId',
  {
    params: WebsiteParams,
    payload: WebsitePayload,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const DeleteChamberWebsiteEndpoint = HttpApiEndpoint.delete(
  'DeleteChamberWebsite',
  '/websites/:websiteId',
  {
    params: WebsiteParams,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const CheckChamberWebsiteEndpoint = HttpApiEndpoint.post(
  'CheckChamberWebsite',
  '/websites/:websiteId/check',
  {
    params: WebsiteParams,
    error: errors,
  },
).middleware(AccountWriteLimit)

export const AdminContactsApi = HttpApiGroup.make('AdminContacts')
  .add(GetChamberContactsEndpoint)
  .add(CreateChamberOfficeEndpoint)
  .add(CreateChamberWebsiteEndpoint)
  .add(CheckChamberContactsEndpoint)
  .add(EditChamberOfficeEndpoint)
  .add(DeleteChamberOfficeEndpoint)
  .add(CheckChamberOfficeEndpoint)
  .add(EditChamberWebsiteEndpoint)
  .add(DeleteChamberWebsiteEndpoint)
  .add(CheckChamberWebsiteEndpoint)
  .middleware(Authentication)
  .prefix('/admin/chambers/contacts')
