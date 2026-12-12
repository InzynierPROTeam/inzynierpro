import { Schema } from 'effect'
import {
  ConflictAnnotations,
  errorFields,
  ForbiddenAnnotations,
  NotFoundAnnotations,
  UnauthorizedAnnotations,
} from '~api-contracts/utils/api-error.js'

export class StaffPermissionRequired extends Schema.TaggedError<
  StaffPermissionRequired,
  { readonly brand: unique symbol }
>()('StaffPermissionRequired', errorFields('staff_permission_required'), ForbiddenAnnotations()) {}

export class AdminRoleRequired extends Schema.TaggedError<
  AdminRoleRequired,
  { readonly brand: unique symbol }
>()('AdminRoleRequired', errorFields('admin_role_required'), ForbiddenAnnotations()) {}

export class StaffAccountNotFound extends Schema.TaggedError<
  StaffAccountNotFound,
  { readonly brand: unique symbol }
>()('StaffAccountNotFound', errorFields('staff_account_not_found'), NotFoundAnnotations()) {}

export class StaffBootstrapClosed extends Schema.TaggedError<
  StaffBootstrapClosed,
  { readonly brand: unique symbol }
>()('StaffBootstrapClosed', errorFields('staff_bootstrap_closed'), ConflictAnnotations()) {}

export class StaffBootstrapTokenInvalid extends Schema.TaggedError<
  StaffBootstrapTokenInvalid,
  { readonly brand: unique symbol }
>()(
  'StaffBootstrapTokenInvalid',
  errorFields('staff_bootstrap_token_invalid'),
  UnauthorizedAnnotations(),
) {}

export class TeamMemberNotFound extends Schema.TaggedError<
  TeamMemberNotFound,
  { readonly brand: unique symbol }
>()('TeamMemberNotFound', errorFields('team_member_not_found'), NotFoundAnnotations()) {}

export class TeamMemberExists extends Schema.TaggedError<
  TeamMemberExists,
  { readonly brand: unique symbol }
>()('TeamMemberExists', errorFields('team_member_exists'), ConflictAnnotations()) {}

export class LastAdminRequired extends Schema.TaggedError<
  LastAdminRequired,
  { readonly brand: unique symbol }
>()('LastAdminRequired', errorFields('last_admin'), ConflictAnnotations()) {}
