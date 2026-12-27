import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

import { ExamBlueprintRefused, ManagedExamBlueprintNotFound } from './errors.js'
import { BlueprintParams, BlueprintPathParams, ExamBlueprintPayload } from './requests.js'
import {
  ExamBlueprintOptions,
  ExamBlueprintPathPreview,
  ManagedExamBlueprint,
  ManagedExamBlueprints,
  PublishedExamBlueprint,
} from './responses.js'

export const GetManagedExamBlueprintsEndpoint = HttpApiEndpoint.get(
  'GetManagedExamBlueprints',
  '/',
  { query: OffsetPagination, success: ManagedExamBlueprints, error: staffOperationErrors },
).middleware(AccountReadLimit)

export const GetExamBlueprintOptionsEndpoint = HttpApiEndpoint.get(
  'GetExamBlueprintOptions',
  '/options',
  { success: ExamBlueprintOptions, error: staffOperationErrors },
).middleware(AccountReadLimit)

export const GetManagedExamBlueprintEndpoint = HttpApiEndpoint.get(
  'GetManagedExamBlueprint',
  '/:blueprintId',
  {
    params: BlueprintParams,
    success: ManagedExamBlueprint,
    error: [...staffOperationErrors, ManagedExamBlueprintNotFound],
  },
).middleware(AccountReadLimit)

export const GetExamBlueprintPathPreviewEndpoint = HttpApiEndpoint.get(
  'GetExamBlueprintPathPreview',
  '/:blueprintId/paths/:pathId/preview',
  {
    params: BlueprintPathParams,
    success: ExamBlueprintPathPreview,
    error: [...staffOperationErrors, ManagedExamBlueprintNotFound],
  },
).middleware(AccountReadLimit)

export const PublishExamBlueprintEndpoint = HttpApiEndpoint.post('PublishExamBlueprint', '/', {
  payload: ExamBlueprintPayload,
  success: PublishedExamBlueprint,
  error: [...staffOperationErrors, ExamBlueprintRefused],
}).middleware(AccountWriteLimit)

export const PublishExamBlueprintVersionEndpoint = HttpApiEndpoint.post(
  'PublishExamBlueprintVersion',
  '/:blueprintId/versions',
  {
    params: BlueprintParams,
    payload: ExamBlueprintPayload,
    success: PublishedExamBlueprint,
    error: [...staffOperationErrors, ManagedExamBlueprintNotFound, ExamBlueprintRefused],
  },
).middleware(AccountWriteLimit)

export const AssignExamBlueprintEndpoint = HttpApiEndpoint.put(
  'AssignExamBlueprint',
  '/:blueprintId/paths/:pathId',
  {
    params: BlueprintPathParams,
    error: [...staffOperationErrors, ManagedExamBlueprintNotFound, ExamBlueprintRefused],
  },
).middleware(AccountWriteLimit)

export const AdminExamBlueprintsApi = HttpApiGroup.make('AdminExamBlueprints')
  .add(GetManagedExamBlueprintsEndpoint)
  .add(GetExamBlueprintOptionsEndpoint)
  .add(GetManagedExamBlueprintEndpoint)
  .add(GetExamBlueprintPathPreviewEndpoint)
  .add(PublishExamBlueprintEndpoint)
  .add(PublishExamBlueprintVersionEndpoint)
  .add(AssignExamBlueprintEndpoint)
  .middleware(Authentication)
  .prefix('/admin/mock-exam-blueprints')
