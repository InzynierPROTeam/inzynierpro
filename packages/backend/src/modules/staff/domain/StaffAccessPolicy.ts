import {
  contentEditPermission,
  hasContentAccess,
  hasPermission,
  type Permission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { isAdmin, isTeamRole } from '@inzpro/domain/common/role'
import { Effect } from 'effect'

import {
  AdminRoleMissing,
  LastAdmin,
  StaffPermissionMissing,
  TeamMemberNotFound,
  TeamMemberPresent,
} from './StaffErrors.js'

type Addition = {
  readonly actor: UserAccess
  readonly current: UserAccess
  readonly next: UserAccess
}

type Replacement = Addition & { readonly hasOtherAdmin: boolean }

export const requirePermission = Effect.fnUntraced(function* (
  access: UserAccess,
  permission: Permission,
) {
  if (!hasPermission(access, permission)) {
    return yield* new StaffPermissionMissing({ permission })
  }
})

export const requireContentAccess = Effect.fnUntraced(function* (access: UserAccess) {
  if (!hasContentAccess(access)) {
    return yield* new StaffPermissionMissing({ permission: contentEditPermission })
  }
})

export const authorizeAddition = Effect.fnUntraced(function* ({ actor, current, next }: Addition) {
  if (isTeamRole(current.role)) {
    return yield* new TeamMemberPresent()
  }

  if (isAdmin(next) && !isAdmin(actor)) {
    return yield* new AdminRoleMissing()
  }
})

export const authorizeReplacement = Effect.fnUntraced(function* ({
  actor,
  current,
  next,
  hasOtherAdmin,
}: Replacement) {
  if (!isTeamRole(current.role)) {
    return yield* new TeamMemberNotFound()
  }

  if ((isAdmin(current) || isAdmin(next)) && !isAdmin(actor)) {
    return yield* new AdminRoleMissing()
  }

  if (isAdmin(current) && !isAdmin(next) && !hasOtherAdmin) {
    return yield* new LastAdmin()
  }
})
