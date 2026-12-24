import { Permission } from '@inzpro/domain/common/permission'
import { Schema } from 'effect'

export class StaffPermissionMissing extends Schema.TaggedError<
  StaffPermissionMissing,
  { readonly brand: unique symbol }
>()('StaffPermissionMissing', { permission: Permission }) {}

export class AdminRoleMissing extends Schema.TaggedError<
  AdminRoleMissing,
  { readonly brand: unique symbol }
>()('AdminRoleMissing', {}) {}

export class TeamMemberPresent extends Schema.TaggedError<
  TeamMemberPresent,
  { readonly brand: unique symbol }
>()('TeamMemberPresent', {}) {}

export class TeamMemberNotFound extends Schema.TaggedError<
  TeamMemberNotFound,
  { readonly brand: unique symbol }
>()('TeamMemberNotFound', {}) {}

export class LastAdmin extends Schema.TaggedError<LastAdmin, { readonly brand: unique symbol }>()(
  'LastAdmin',
  {},
) {}
