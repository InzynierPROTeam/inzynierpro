import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'

import { CatalogueCodeExists, CatalogueEntryNotFound, CataloguePathExists } from './errors.js'
import {
  CatalogueNamePayload,
  CataloguePathParams,
  CataloguePathPayload,
  KindParams,
  NewQualificationKindPayload,
  NewQualificationScopePayload,
  NewSpecializationPayload,
  PathPublicationPayload,
  ScopeParams,
  SpecializationParams,
  SpecializationPayload,
} from './requests.js'
import {
  CreatedPath,
  CreatedQualificationKind,
  CreatedQualificationScope,
  CreatedSpecialization,
  PathCatalogue,
} from './responses.js'

export const GetPathCatalogueEndpoint = HttpApiEndpoint.get('GetPathCatalogue', '/', {
  success: PathCatalogue,
  error: staffOperationErrors,
}).middleware(AccountReadLimit)

export const EditSpecializationEndpoint = HttpApiEndpoint.put(
  'EditSpecialization',
  '/specializations/:specializationId',
  {
    params: SpecializationParams,
    payload: SpecializationPayload,
    error: [...staffOperationErrors, CatalogueEntryNotFound],
  },
).middleware(AccountWriteLimit)

export const EditQualificationKindEndpoint = HttpApiEndpoint.put(
  'EditQualificationKind',
  '/kinds/:kindId',
  {
    params: KindParams,
    payload: CatalogueNamePayload,
    error: [...staffOperationErrors, CatalogueEntryNotFound],
  },
).middleware(AccountWriteLimit)

export const EditQualificationScopeEndpoint = HttpApiEndpoint.put(
  'EditQualificationScope',
  '/scopes/:scopeId',
  {
    params: ScopeParams,
    payload: CatalogueNamePayload,
    error: [...staffOperationErrors, CatalogueEntryNotFound],
  },
).middleware(AccountWriteLimit)

export const CreateSpecializationEndpoint = HttpApiEndpoint.post(
  'CreateSpecialization',
  '/specializations',
  {
    payload: NewSpecializationPayload,
    success: CreatedSpecialization,
    error: [...staffOperationErrors, CatalogueEntryNotFound, CatalogueCodeExists],
  },
).middleware(AccountWriteLimit)

export const CreateQualificationKindEndpoint = HttpApiEndpoint.post(
  'CreateQualificationKind',
  '/kinds',
  {
    payload: NewQualificationKindPayload,
    success: CreatedQualificationKind,
    error: [...staffOperationErrors, CatalogueCodeExists],
  },
).middleware(AccountWriteLimit)

export const CreateQualificationScopeEndpoint = HttpApiEndpoint.post(
  'CreateQualificationScope',
  '/scopes',
  {
    payload: NewQualificationScopePayload,
    success: CreatedQualificationScope,
    error: [...staffOperationErrors, CatalogueCodeExists],
  },
).middleware(AccountWriteLimit)

export const CreatePathEndpoint = HttpApiEndpoint.post('CreatePath', '/paths', {
  payload: CataloguePathPayload,
  success: CreatedPath,
  error: [...staffOperationErrors, CatalogueEntryNotFound, CataloguePathExists],
}).middleware(AccountWriteLimit)

export const SetPathPublicationEndpoint = HttpApiEndpoint.put(
  'SetPathPublication',
  '/paths/:pathId/publication',
  {
    params: CataloguePathParams,
    payload: PathPublicationPayload,
    error: [...staffOperationErrors, CatalogueEntryNotFound],
  },
).middleware(AccountWriteLimit)

export const AdminPathCatalogueApi = HttpApiGroup.make('AdminPathCatalogue')
  .add(GetPathCatalogueEndpoint)
  .add(EditSpecializationEndpoint)
  .add(EditQualificationKindEndpoint)
  .add(EditQualificationScopeEndpoint)
  .add(CreateSpecializationEndpoint)
  .add(CreateQualificationKindEndpoint)
  .add(CreateQualificationScopeEndpoint)
  .add(CreatePathEndpoint)
  .add(SetPathPublicationEndpoint)
  .middleware(Authentication)
  .prefix('/admin/path-catalogue')
