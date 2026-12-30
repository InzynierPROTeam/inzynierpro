import {
  type GetCurrentGuidelinesRequest,
  getCurrentGuidelines,
  getGuidelinesVersion,
  type GetGuidelinesVersionRequest,
  listGuidelinesVersions,
  type ListGuidelinesVersionsRequest,
} from '@inzpro/api-client/modules/editorial-guidelines'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { editorialGuidelinesKeys } from './keys.js'

export const currentGuidelinesQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetCurrentGuidelinesRequest,
) =>
  effectQueryOptions(
    editorialGuidelinesKeys.current(userId, req),
    getCurrentGuidelines(req),
    httpClient,
  )

export const guidelinesVersionsQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListGuidelinesVersionsRequest,
) =>
  effectQueryOptions(
    editorialGuidelinesKeys.versions(userId, req),
    listGuidelinesVersions(req),
    httpClient,
  )

export const guidelinesVersionQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetGuidelinesVersionRequest,
) =>
  effectQueryOptions(
    editorialGuidelinesKeys.version(userId, req),
    getGuidelinesVersion(req),
    httpClient,
  )
