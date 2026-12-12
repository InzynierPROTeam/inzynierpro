import { type Permission } from '@inzpro/domain/common/permission'
import { Data } from 'effect'

export class StaffPermissionMissing extends Data.TaggedError('StaffPermissionMissing')<{
  readonly permission: Permission
}> {}

export class AdminRoleMissing extends Data.TaggedError('AdminRoleMissing') {}

export class StaffAccountMissing extends Data.TaggedError('StaffAccountMissing') {}

export class StaffAlreadyBootstrapped extends Data.TaggedError('StaffAlreadyBootstrapped') {}

export class TeamMemberMissing extends Data.TaggedError('TeamMemberMissing') {}

export class TeamMemberPresent extends Data.TaggedError('TeamMemberPresent') {}

export class LastAdmin extends Data.TaggedError('LastAdmin') {}
