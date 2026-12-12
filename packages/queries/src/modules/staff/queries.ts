import {
  getTeamMember,
  listAccessHistory,
  listTeam,
  type GetTeamMemberRequest,
  type ListAccessHistoryRequest,
  type ListTeamRequest,
} from '@inzpro/api-client/modules/staff'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { HttpClient } from 'effect/http'
import { effectQueryOptions } from '~queries/lib/effect-query-options.js'

import { staffKeys } from './keys.js'

export const teamQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListTeamRequest,
) => effectQueryOptions(staffKeys.listTeam(userId, req), listTeam(req), httpClient)

export const teamMemberQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: GetTeamMemberRequest,
) => effectQueryOptions(staffKeys.getTeamMember(userId, req), getTeamMember(req), httpClient)

export const accessHistoryQueryOptions = (
  httpClient: HttpClient.HttpClient,
  userId: UserId,
  req: ListAccessHistoryRequest,
) =>
  effectQueryOptions(staffKeys.listAccessHistory(userId, req), listAccessHistory(req), httpClient)
