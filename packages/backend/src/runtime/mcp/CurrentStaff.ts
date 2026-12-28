import type { UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context } from 'effect'

export class CurrentStaff extends Context.Service<
  CurrentStaff,
  UserAccess & { readonly userId: UserId }
>()('backend/runtime/mcp/CurrentStaff') {}
