import { runApi } from '@inzpro/api-client/lib/run-api'
import * as categories from '@inzpro/api-client/modules/admin-oral-categories'
import { apiHttpClient } from '~admin/lib/api-client'

export const createOralCategory = (req: categories.CreateOralCategoryRequest) =>
  runApi(categories.createOralCategory(req), apiHttpClient)

export const editOralCategory = (req: categories.EditOralCategoryRequest) =>
  runApi(categories.editOralCategory(req), apiHttpClient)

export const deleteOralCategory = (req: categories.DeleteOralCategoryRequest) =>
  runApi(categories.deleteOralCategory(req), apiHttpClient)

export const setOralCategoryPaths = (req: categories.SetOralCategoryPathsRequest) =>
  runApi(categories.setOralCategoryPaths(req), apiHttpClient)

export const reorderPathOralCategories = (req: categories.ReorderPathOralCategoriesRequest) =>
  runApi(categories.reorderPathOralCategories(req), apiHttpClient)
