import {
  AdminRoleRequired,
  LastAdminRequired,
  StaffAccountNotFound,
  StaffBootstrapClosed,
  StaffBootstrapTokenInvalid,
  StaffPermissionRequired,
  TeamMemberExists,
  TeamMemberNotFound,
} from '@inzpro/api-contracts/modules/staff/errors'
import { RouteNotFound } from '@inzpro/api-contracts/utils/api-error'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failStaffRead = logAndFailInternalServerError('Could not read the staff data.')

export const failStaffWrite = logAndFailInternalServerError('Could not update the staff data.')

export const staffPermissionRequired = Effect.fail(
  new StaffPermissionRequired({
    type: 'staff_permission_required',
    message: 'You do not have the permission this operation requires.',
  }),
)

export const adminRoleRequired = Effect.fail(
  new AdminRoleRequired({
    type: 'admin_role_required',
    message: 'Only an admin can change the admin role.',
  }),
)

export const staffAccountNotFound = Effect.fail(
  new StaffAccountNotFound({
    type: 'staff_account_not_found',
    message: 'No account uses this e-mail address.',
  }),
)

export const staffBootstrapClosed = Effect.fail(
  new StaffBootstrapClosed({
    type: 'staff_bootstrap_closed',
    message: 'An admin already exists.',
  }),
)

export const staffBootstrapTokenInvalid = Effect.fail(
  new StaffBootstrapTokenInvalid({
    type: 'staff_bootstrap_token_invalid',
    message: 'The bootstrap token is missing or wrong.',
  }),
)

export const staffBootstrapUnavailable = Effect.fail(
  new RouteNotFound({
    type: 'route_not_found',
    message: 'The requested API route was not found.',
  }),
)

export const teamMemberNotFound = Effect.fail(
  new TeamMemberNotFound({
    type: 'team_member_not_found',
    message: 'This account is not a team member.',
  }),
)

export const teamMemberExists = Effect.fail(
  new TeamMemberExists({
    type: 'team_member_exists',
    message: 'This account is already in the team.',
  }),
)

export const lastAdminRequired = Effect.fail(
  new LastAdminRequired({
    type: 'last_admin',
    message: 'At least one admin must remain.',
  }),
)
