import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'

import { IdentityToolkit } from './IdentityToolkit.js'

export const layer = IdentityToolkit.toLayer({
  whoami: () =>
    CurrentStaff.useSync(({ userId, role, permissions }) => ({ userId, role, permissions })),
})
