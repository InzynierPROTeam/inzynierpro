import { Permission } from '@inzpro/domain/common/permission'
import { UserRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'

const Whoami = Tool.make('whoami', {
  description: 'Returns the signed-in InżynierPRO account with its role and permissions.',
  success: Schema.Struct({
    userId: UserId,
    role: UserRole,
    permissions: Schema.Array(Permission),
  }),
  dependencies: [CurrentStaff],
}).annotate(Tool.Readonly, true)

export const IdentityToolkit = Toolkit.make(Whoami)
