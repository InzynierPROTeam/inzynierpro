import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import {
  PathAccessDenied,
  PathLimitReached,
  InvalidPathConfiguration,
  GoalConflict,
} from '~api-contracts/modules/preparation/errors.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

import {
  ChangeGoalPayload,
  CompleteOnboardingPayload,
  PathParams,
  SetDistrictChamberPayload,
} from './requests.js'
import { MyChamberResponse } from './responses.js'
import {
  GoalHistoryResponse,
  GoalOptionsResponse,
  PathMutationResponse,
  PathResponse,
  QualificationPathsResponse,
} from './responses.js'

export const GetPathsEndpoint = HttpApiEndpoint.get('GetPaths', '/paths', {
  query: CursorPagination,
  success: QualificationPathsResponse,
  error: [InvalidRequest],
}).middleware(AccountReadLimit)

export const GetPathEndpoint = HttpApiEndpoint.get('GetPath', '/paths/:qualificationPathId', {
  params: PathParams,
  success: PathResponse,
}).middleware(AccountReadLimit)

export const CompleteOnboardingEndpoint = HttpApiEndpoint.post(
  'CompleteOnboarding',
  '/onboarding',
  {
    payload: CompleteOnboardingPayload,
    success: PathMutationResponse,
    error: [InvalidPathConfiguration, PathLimitReached],
  },
).middleware(AccountWriteLimit)

export const ArchivePathEndpoint = HttpApiEndpoint.post(
  'ArchivePath',
  '/paths/:qualificationPathId/archive',
  {
    params: PathParams,
    success: PathMutationResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountWriteLimit)

export const RestorePathEndpoint = HttpApiEndpoint.post(
  'RestorePath',
  '/paths/:qualificationPathId/restore',
  {
    params: PathParams,
    success: PathMutationResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountWriteLimit)

export const ExtendPathEndpoint = HttpApiEndpoint.post(
  'ExtendPath',
  '/paths/:qualificationPathId/extend',
  {
    params: PathParams,
    success: PathMutationResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountWriteLimit)

export const ChangeGoalEndpoint = HttpApiEndpoint.post(
  'ChangeGoal',
  '/paths/:qualificationPathId/goal',
  {
    params: PathParams,
    payload: ChangeGoalPayload,
    success: PathMutationResponse,
    error: [PathAccessDenied, InvalidPathConfiguration, GoalConflict],
  },
).middleware(AccountWriteLimit)

export const SetDistrictChamberEndpoint = HttpApiEndpoint.post(
  'SetDistrictChamber',
  '/paths/:qualificationPathId/district-chamber',
  {
    params: PathParams,
    payload: SetDistrictChamberPayload,
    success: PathMutationResponse,
    error: [PathAccessDenied, InvalidPathConfiguration],
  },
).middleware(AccountWriteLimit)

export const GetGoalHistoryEndpoint = HttpApiEndpoint.get(
  'GetGoalHistory',
  '/paths/:qualificationPathId/goals',
  {
    params: PathParams,
    query: CursorPagination,
    success: GoalHistoryResponse,
    error: [InvalidRequest, PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetGoalOptionsEndpoint = HttpApiEndpoint.get(
  'GetGoalOptions',
  '/paths/:qualificationPathId/goal-options',
  {
    params: PathParams,
    query: CursorPagination,
    success: GoalOptionsResponse,
    error: [InvalidRequest, PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetMyChamberEndpoint = HttpApiEndpoint.get(
  'GetMyChamber',
  '/paths/:qualificationPathId/chamber',
  {
    params: PathParams,
    success: MyChamberResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const PreparationApi = HttpApiGroup.make('Preparation')
  .add(GetMyChamberEndpoint)
  .add(GetPathsEndpoint)
  .add(GetPathEndpoint)
  .add(CompleteOnboardingEndpoint)
  .add(ArchivePathEndpoint)
  .add(RestorePathEndpoint)
  .add(ExtendPathEndpoint)
  .add(ChangeGoalEndpoint)
  .add(SetDistrictChamberEndpoint)
  .add(GetGoalHistoryEndpoint)
  .add(GetGoalOptionsEndpoint)
  .middleware(Authentication)
  .prefix('/preparation')
