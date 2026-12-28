import { describe, expect, it } from '@effect/vitest'
import { mcpScope, offlineAccessScope } from '@inzpro/domain/modules/identity/oauth'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Option } from 'effect'

import * as AccessTokenPolicy from './AccessTokenPolicy.js'

const userId = UserId.make('0199b1f0-0000-7000-8000-000000000001')
const now = DateTime.makeUnsafe('2026-01-01T12:00:00Z')

const token: AccessTokenPolicy.StoredAccessToken = {
  userId,
  scopes: [mcpScope, offlineAccessScope],
  expiresAt: DateTime.makeUnsafe('2026-01-01T13:00:00Z'),
  revoked: false,
  accountPendingDeletion: false,
}

describe('access token policy', () => {
  it('names the account of a live MCP token', () => {
    expect(AccessTokenPolicy.mcpUserOf(token, now)).toEqual(Option.some(userId))
  })

  it.each<[string, Partial<AccessTokenPolicy.StoredAccessToken>]>([
    ['is revoked', { revoked: true }],
    ['has expired', { expiresAt: now }],
    ['lacks the MCP scope', { scopes: [offlineAccessScope] }],
    ['belongs to an account pending deletion', { accountPendingDeletion: true }],
  ])('refuses a token that %s', (_reason, change) => {
    expect(AccessTokenPolicy.mcpUserOf({ ...token, ...change }, now)).toEqual(Option.none())
  })
})
