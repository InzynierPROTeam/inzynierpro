import type {
  GetManagedOralCategoriesEndpoint,
  CreateOralCategoryEndpoint,
  EditOralCategoryEndpoint,
  DeleteOralCategoryEndpoint,
  SetOralCategoryPathsEndpoint,
  ReorderPathOralCategoriesEndpoint,
} from '@inzpro/api-contracts/modules/oral-categories/api'
import type { Effect } from 'effect'
import { apiAction } from '~api-client/lib/api-action.js'
import type { InferEndpointRequest } from '~api-client/lib/types.js'

export const getManagedOralCategories = (req: GetManagedOralCategoriesRequest = {}) =>
  apiAction(api => api.AdminOralCategories.GetManagedOralCategories(req))

export type GetManagedOralCategoriesRequest = InferEndpointRequest<
  typeof GetManagedOralCategoriesEndpoint
>

export type GetManagedOralCategoriesRes = Effect.Success<
  ReturnType<typeof getManagedOralCategories>
>

export type GetManagedOralCategoriesError = Effect.Error<
  ReturnType<typeof getManagedOralCategories>
>

export const createOralCategory = (req: CreateOralCategoryRequest) =>
  apiAction(api => api.AdminOralCategories.CreateOralCategory(req))

export type CreateOralCategoryRequest = InferEndpointRequest<typeof CreateOralCategoryEndpoint>

export type CreateOralCategoryRes = Effect.Success<ReturnType<typeof createOralCategory>>

export type CreateOralCategoryError = Effect.Error<ReturnType<typeof createOralCategory>>

export const editOralCategory = (req: EditOralCategoryRequest) =>
  apiAction(api => api.AdminOralCategories.EditOralCategory(req))

export type EditOralCategoryRequest = InferEndpointRequest<typeof EditOralCategoryEndpoint>

export type EditOralCategoryRes = Effect.Success<ReturnType<typeof editOralCategory>>

export type EditOralCategoryError = Effect.Error<ReturnType<typeof editOralCategory>>

export const deleteOralCategory = (req: DeleteOralCategoryRequest) =>
  apiAction(api => api.AdminOralCategories.DeleteOralCategory(req))

export type DeleteOralCategoryRequest = InferEndpointRequest<typeof DeleteOralCategoryEndpoint>

export type DeleteOralCategoryRes = Effect.Success<ReturnType<typeof deleteOralCategory>>

export type DeleteOralCategoryError = Effect.Error<ReturnType<typeof deleteOralCategory>>

export const setOralCategoryPaths = (req: SetOralCategoryPathsRequest) =>
  apiAction(api => api.AdminOralCategories.SetOralCategoryPaths(req))

export type SetOralCategoryPathsRequest = InferEndpointRequest<typeof SetOralCategoryPathsEndpoint>

export type SetOralCategoryPathsRes = Effect.Success<ReturnType<typeof setOralCategoryPaths>>

export type SetOralCategoryPathsError = Effect.Error<ReturnType<typeof setOralCategoryPaths>>

export const reorderPathOralCategories = (req: ReorderPathOralCategoriesRequest) =>
  apiAction(api => api.AdminOralCategories.ReorderPathOralCategories(req))

export type ReorderPathOralCategoriesRequest = InferEndpointRequest<
  typeof ReorderPathOralCategoriesEndpoint
>

export type ReorderPathOralCategoriesRes = Effect.Success<
  ReturnType<typeof reorderPathOralCategories>
>

export type ReorderPathOralCategoriesError = Effect.Error<
  ReturnType<typeof reorderPathOralCategories>
>
