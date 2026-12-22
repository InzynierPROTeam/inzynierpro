import { Schema } from 'effect'
import {
  ConflictAnnotations,
  contractError,
  ForbiddenAnnotations,
  NotFoundAnnotations,
  UnauthorizedAnnotations,
} from '~api-contracts/utils/api-error.js'

export class StaffPermissionRequired extends Schema.TaggedError<
  StaffPermissionRequired,
  { readonly brand: unique symbol }
>()(
  'StaffPermissionRequired',
  contractError(
    'staff_permission_required',
    'You do not have the permission this operation requires.',
  ),
  ForbiddenAnnotations(),
) {}

export class AdminRoleRequired extends Schema.TaggedError<
  AdminRoleRequired,
  { readonly brand: unique symbol }
>()(
  'AdminRoleRequired',
  contractError('admin_role_required', 'Only an admin can change the admin role.'),
  ForbiddenAnnotations(),
) {}

export class StaffAccountNotFound extends Schema.TaggedError<
  StaffAccountNotFound,
  { readonly brand: unique symbol }
>()(
  'StaffAccountNotFound',
  contractError('staff_account_not_found', 'No account uses this e-mail address.'),
  NotFoundAnnotations(),
) {}

export class StaffBootstrapClosed extends Schema.TaggedError<
  StaffBootstrapClosed,
  { readonly brand: unique symbol }
>()(
  'StaffBootstrapClosed',
  contractError('staff_bootstrap_closed', 'An admin already exists.'),
  ConflictAnnotations(),
) {}

export class StaffBootstrapTokenInvalid extends Schema.TaggedError<
  StaffBootstrapTokenInvalid,
  { readonly brand: unique symbol }
>()(
  'StaffBootstrapTokenInvalid',
  contractError('staff_bootstrap_token_invalid', 'The bootstrap token is missing or wrong.'),
  UnauthorizedAnnotations(),
) {}

export class TeamMemberNotFound extends Schema.TaggedError<
  TeamMemberNotFound,
  { readonly brand: unique symbol }
>()(
  'TeamMemberNotFound',
  contractError('team_member_not_found', 'This account is not a team member.'),
  NotFoundAnnotations(),
) {}

export class TeamMemberExists extends Schema.TaggedError<
  TeamMemberExists,
  { readonly brand: unique symbol }
>()(
  'TeamMemberExists',
  contractError('team_member_exists', 'This account is already in the team.'),
  ConflictAnnotations(),
) {}

export class LastAdminRequired extends Schema.TaggedError<
  LastAdminRequired,
  { readonly brand: unique symbol }
>()(
  'LastAdminRequired',
  contractError('last_admin', 'At least one admin must remain.'),
  ConflictAnnotations(),
) {}
