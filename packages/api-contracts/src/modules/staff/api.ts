import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import {
  AccountReadLimit,
  AccountWriteLimit,
  AdminBootstrapLimit,
} from '~api-contracts/middleware/rate-limit/api.js'
import { InvalidRequest, RouteNotFound } from '~api-contracts/utils/api-error.js'

import {
  AdminRoleRequired,
  LastAdminRequired,
  StaffAccountNotFound,
  StaffBootstrapClosed,
  StaffBootstrapTokenInvalid,
  StaffPermissionRequired,
  TeamMemberExists,
  TeamMemberNotFound,
} from './errors.js'
import {
  AccessHistoryQuery,
  StaffActivityQuery,
  AddTeamMemberPayload,
  BootstrapStaffPayload,
  ChangeTeamMemberAccessPayload,
  TeamMemberParams,
  TeamQuery,
} from './requests.js'
import {
  AccessHistoryResponse,
  StaffActivityResponse,
  BootstrapStaffResponse,
  TeamMember,
  TeamResponse,
} from './responses.js'

export const ListTeamEndpoint = HttpApiEndpoint.get('ListTeam', '/admin/team', {
  query: TeamQuery,
  success: TeamResponse,
  error: [InvalidRequest, StaffPermissionRequired],
}).middleware(AccountReadLimit)

export const GetTeamMemberEndpoint = HttpApiEndpoint.get('GetTeamMember', '/admin/team/:userId', {
  params: TeamMemberParams,
  success: TeamMember,
  error: [InvalidRequest, StaffPermissionRequired, TeamMemberNotFound],
}).middleware(AccountReadLimit)

export const AddTeamMemberEndpoint = HttpApiEndpoint.post('AddTeamMember', '/admin/team', {
  payload: AddTeamMemberPayload,
  success: TeamMember,
  error: [
    InvalidRequest,
    StaffPermissionRequired,
    AdminRoleRequired,
    StaffAccountNotFound,
    TeamMemberExists,
  ],
}).middleware(AccountWriteLimit)

export const ChangeTeamMemberAccessEndpoint = HttpApiEndpoint.put(
  'ChangeTeamMemberAccess',
  '/admin/team/:userId/access',
  {
    params: TeamMemberParams,
    payload: ChangeTeamMemberAccessPayload,
    success: TeamMember,
    error: [
      InvalidRequest,
      StaffPermissionRequired,
      AdminRoleRequired,
      TeamMemberNotFound,
      LastAdminRequired,
    ],
  },
).middleware(AccountWriteLimit)

export const RemoveTeamMemberEndpoint = HttpApiEndpoint.delete(
  'RemoveTeamMember',
  '/admin/team/:userId',
  {
    params: TeamMemberParams,
    error: [
      InvalidRequest,
      StaffPermissionRequired,
      AdminRoleRequired,
      TeamMemberNotFound,
      LastAdminRequired,
    ],
  },
).middleware(AccountWriteLimit)

export const ListAccessHistoryEndpoint = HttpApiEndpoint.get(
  'ListAccessHistory',
  '/admin/team/:userId/access-history',
  {
    params: TeamMemberParams,
    query: AccessHistoryQuery,
    success: AccessHistoryResponse,
    error: [InvalidRequest, StaffPermissionRequired, TeamMemberNotFound],
  },
).middleware(AccountReadLimit)

export const BootstrapStaffEndpoint = HttpApiEndpoint.post('BootstrapStaff', '/admin/bootstrap', {
  payload: BootstrapStaffPayload,
  success: BootstrapStaffResponse,
  error: [
    InvalidRequest,
    RouteNotFound,
    StaffBootstrapTokenInvalid,
    StaffAccountNotFound,
    StaffBootstrapClosed,
  ],
}).middleware(AdminBootstrapLimit)

export const ListStaffActivityEndpoint = HttpApiEndpoint.get(
  'ListStaffActivity',
  '/admin/activity',
  {
    query: StaffActivityQuery,
    success: StaffActivityResponse,
    error: [InvalidRequest, StaffPermissionRequired],
  },
).middleware(AccountReadLimit)

export const StaffApi = HttpApiGroup.make('Staff')
  .add(ListTeamEndpoint)
  .add(ListStaffActivityEndpoint)
  .add(GetTeamMemberEndpoint)
  .add(AddTeamMemberEndpoint)
  .add(ChangeTeamMemberAccessEndpoint)
  .add(RemoveTeamMemberEndpoint)
  .add(ListAccessHistoryEndpoint)
  .middleware(Authentication)

export const StaffBootstrapApi = HttpApiGroup.make('StaffBootstrap').add(BootstrapStaffEndpoint)
