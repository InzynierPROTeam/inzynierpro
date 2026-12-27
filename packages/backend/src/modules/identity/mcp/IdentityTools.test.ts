import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { McpProtocol, McpServer, McpTest } from 'effect/ai'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'

import { IdentityToolkit } from './IdentityToolkit.js'
import * as IdentityTools from './IdentityTools.js'

const staff: CurrentStaff['Service'] = {
  userId: UserId.make('0190a000-0000-7000-8000-000000000001'),
  role: staffRole,
  permissions: [contentEditPermission],
}

const signedIn = McpServer.middleware<{ provides: CurrentStaff }>()(effect =>
  Effect.provideService(effect, CurrentStaff, staff),
)

const registrations = McpServer.toolkit(IdentityToolkit).pipe(
  Layer.provide(signedIn.layer),
  Layer.provide(IdentityTools.layer),
)

describe('IdentityTools', () => {
  it.effect('tells which account the client acts as', () =>
    Effect.gen(function* () {
      const client = yield* McpTest.makeClient(registrations, {
        protocols: [McpProtocol.v2025_11_25],
      })

      const answered = yield* client.callTool({ name: 'whoami', arguments: {} })

      expect(answered.structuredContent).toEqual(staff)
    }),
  )
})
