import type { UserAccess } from '@inzpro/domain/common/permission'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context } from 'effect'

export class CurrentStaff extends Context.Service<
  CurrentStaff,
  UserAccess & { readonly userId: UserId; readonly clientId?: OauthClientKey }
>()('backend/runtime/mcp/CurrentStaff') {}
