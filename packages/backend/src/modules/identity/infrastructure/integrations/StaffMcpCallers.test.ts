import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission, type UserAccess } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { mcpScope } from '@inzpro/domain/modules/identity/oauth'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Layer, Option, Redacted } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { McpCallers } from '~backend/runtime/mcp/McpCallers.js'

import { AccessTokenReader } from '../../application/ports/AccessTokenReader.js'
import * as StaffMcpCallers from './StaffMcpCallers.js'

const userId = UserId.make('0190a000-0000-7000-8000-000000000001')
const access: UserAccess = { role: staffRole, permissions: [contentEditPermission] }

const callers = StaffMcpCallers.layer.pipe(
  Layer.provide(
    Layer.merge(
      Layer.mock(AccessTokenReader)({
        findByToken: token =>
          Effect.succeed(
            Redacted.value(token) === 'issued'
              ? Option.some({
                  clientId: OauthClientKey.make('oauth-client'),
                  userId,
                  scopes: [mcpScope],
                  expiresAt: DateTime.makeUnsafe('2999-01-01T00:00:00Z'),
                  revoked: false,
                  accountPendingDeletion: false,
                })
              : Option.none(),
          ),
      }),
      Layer.mock(StaffAccess)({ accessOf: () => Effect.succeed(access) }),
    ),
  ),
)

describe('StaffMcpCallers', () => {
  it.effect('names the account of an issued token with its grants', () =>
    Effect.gen(function* () {
      const mcpCallers = yield* McpCallers

      expect(yield* mcpCallers.findByToken(Redacted.make('issued'))).toEqual(
        Option.some({ ...access, clientId: OauthClientKey.make('oauth-client'), userId }),
      )
      expect(yield* mcpCallers.findByToken(Redacted.make('guessed'))).toEqual(Option.none())
    }).pipe(Effect.provide(callers)),
  )
})
