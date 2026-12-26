import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'

import {
  ManagedOralCategoryNotFound,
  OralCategoryAssignmentInvalid,
  OralCategoryHasQuestions,
} from './errors.js'
import {
  CategoryPathParams,
  CategoryPathsPayload,
  ManagedCategoryParams,
  ManagedCategoryPayload,
  PathCategoryOrderPayload,
} from './requests.js'
import { CreatedOralCategory, ManagedOralCategories } from './responses.js'

export const GetManagedOralCategoriesEndpoint = HttpApiEndpoint.get(
  'GetManagedOralCategories',
  '/',
  { success: ManagedOralCategories, error: staffOperationErrors },
).middleware(AccountReadLimit)

export const CreateOralCategoryEndpoint = HttpApiEndpoint.post('CreateOralCategory', '/', {
  payload: ManagedCategoryPayload,
  success: CreatedOralCategory,
  error: staffOperationErrors,
}).middleware(AccountWriteLimit)

export const EditOralCategoryEndpoint = HttpApiEndpoint.put('EditOralCategory', '/:categoryId', {
  params: ManagedCategoryParams,
  payload: ManagedCategoryPayload,
  error: [...staffOperationErrors, ManagedOralCategoryNotFound],
}).middleware(AccountWriteLimit)

export const DeleteOralCategoryEndpoint = HttpApiEndpoint.delete(
  'DeleteOralCategory',
  '/:categoryId',
  {
    params: ManagedCategoryParams,
    error: [...staffOperationErrors, ManagedOralCategoryNotFound, OralCategoryHasQuestions],
  },
).middleware(AccountWriteLimit)

export const SetOralCategoryPathsEndpoint = HttpApiEndpoint.put(
  'SetOralCategoryPaths',
  '/:categoryId/paths',
  {
    params: ManagedCategoryParams,
    payload: CategoryPathsPayload,
    error: [...staffOperationErrors, ManagedOralCategoryNotFound, OralCategoryAssignmentInvalid],
  },
).middleware(AccountWriteLimit)

export const ReorderPathOralCategoriesEndpoint = HttpApiEndpoint.put(
  'ReorderPathOralCategories',
  '/paths/:pathId/order',
  {
    params: CategoryPathParams,
    payload: PathCategoryOrderPayload,
    error: [...staffOperationErrors, OralCategoryAssignmentInvalid],
  },
).middleware(AccountWriteLimit)

export const AdminOralCategoriesApi = HttpApiGroup.make('AdminOralCategories')
  .add(GetManagedOralCategoriesEndpoint)
  .add(CreateOralCategoryEndpoint)
  .add(EditOralCategoryEndpoint)
  .add(DeleteOralCategoryEndpoint)
  .add(SetOralCategoryPathsEndpoint)
  .add(ReorderPathOralCategoriesEndpoint)
  .middleware(Authentication)
  .prefix('/admin/oral-categories')
