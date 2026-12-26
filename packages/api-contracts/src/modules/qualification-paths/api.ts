import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { PublicReadLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

import { QualificationKindsQuery, QualificationScopesQuery, ResolvePathQuery } from './requests.js'
import {
  QualificationKindsResponse,
  QualificationScopesResponse,
  ResolvedPathResponse,
  SpecializationsResponse,
} from './responses.js'

export const ListSpecializationsEndpoint = HttpApiEndpoint.get(
  'ListSpecializations',
  '/specializations',
  {
    query: CursorPagination,
    success: SpecializationsResponse,
    error: [InvalidRequest],
  },
).middleware(PublicReadLimit)

export const ListQualificationKindsEndpoint = HttpApiEndpoint.get(
  'ListQualificationKinds',
  '/qualification-kinds',
  {
    query: QualificationKindsQuery,
    success: QualificationKindsResponse,
    error: [InvalidRequest],
  },
).middleware(PublicReadLimit)

export const ListQualificationScopesEndpoint = HttpApiEndpoint.get(
  'ListQualificationScopes',
  '/qualification-scopes',
  {
    query: QualificationScopesQuery,
    success: QualificationScopesResponse,
    error: [InvalidRequest],
  },
).middleware(PublicReadLimit)

export const ResolveQualificationPathEndpoint = HttpApiEndpoint.get(
  'ResolveQualificationPath',
  '/resolve',
  {
    query: ResolvePathQuery,
    success: ResolvedPathResponse,
    error: [InvalidRequest],
  },
).middleware(PublicReadLimit)

export const QualificationPathsApi = HttpApiGroup.make('QualificationPaths')
  .add(ListSpecializationsEndpoint)
  .add(ListQualificationKindsEndpoint)
  .add(ListQualificationScopesEndpoint)
  .add(ResolveQualificationPathEndpoint)
  .prefix('/qualification-paths')
