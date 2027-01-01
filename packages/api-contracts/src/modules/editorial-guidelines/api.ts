import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { staffOperationErrors } from '~api-contracts/modules/learning-content/api.js'
import { OffsetPagination } from '~api-contracts/utils/pagination.js'

import { GuidelinesChanged, GuidelinesVersionNotFound } from './errors.js'
import {
  GuidelinesParams,
  GuidelinesVersionParams,
  NewGuidelinesVersionPayload,
} from './requests.js'
import { GuidelinesVersion, GuidelinesVersionsResponse } from './responses.js'

export const ListGuidelinesVersionsEndpoint = HttpApiEndpoint.get(
  'ListGuidelinesVersions',
  '/:kind',
  {
    params: GuidelinesParams,
    query: OffsetPagination,
    success: GuidelinesVersionsResponse,
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const GetCurrentGuidelinesEndpoint = HttpApiEndpoint.get(
  'GetCurrentGuidelines',
  '/:kind/current',
  {
    params: GuidelinesParams,
    success: Schema.NullOr(GuidelinesVersion),
    error: staffOperationErrors,
  },
).middleware(AccountReadLimit)

export const GetGuidelinesVersionEndpoint = HttpApiEndpoint.get(
  'GetGuidelinesVersion',
  '/:kind/:number',
  {
    params: GuidelinesVersionParams,
    success: GuidelinesVersion,
    error: [...staffOperationErrors, GuidelinesVersionNotFound],
  },
).middleware(AccountReadLimit)

export const SaveEditorialGuidelinesEndpoint = HttpApiEndpoint.post(
  'SaveEditorialGuidelines',
  '/:kind',
  {
    params: GuidelinesParams,
    payload: NewGuidelinesVersionPayload,
    success: GuidelinesVersion,
    error: [...staffOperationErrors, GuidelinesChanged],
  },
).middleware(AccountWriteLimit)

export const EditorialGuidelinesApi = HttpApiGroup.make('EditorialGuidelines')
  .add(ListGuidelinesVersionsEndpoint)
  .add(GetCurrentGuidelinesEndpoint)
  .add(GetGuidelinesVersionEndpoint)
  .add(SaveEditorialGuidelinesEndpoint)
  .middleware(Authentication)
  .prefix('/admin/editorial-guidelines')
