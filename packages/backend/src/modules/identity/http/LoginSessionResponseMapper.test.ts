import { describe, expect, it } from '@effect/vitest'
import { LoginSession } from '@inzpro/api-contracts/modules/identity/responses'
import { LoginSessionId } from '@inzpro/domain/modules/identity/login-session'
import { DateTime, Option, Schema } from 'effect'

import * as LoginSessionResponseMapper from './LoginSessionResponseMapper.js'

const session = {
  id: LoginSessionId.make('0190a000-0000-7000-8000-000000000001'),
  token: 'token',
  createdAt: DateTime.makeUnsafe('2026-11-13T08:00:00.000Z'),
  expiresAt: DateTime.makeUnsafe('2026-11-20T08:00:00.000Z'),
}

describe('LoginSessionResponseMapper', () => {
  it.each([
    { userAgent: Option.some('Test browser'), shown: 'Test browser' },
    { userAgent: Option.none<string>(), shown: null },
  ])('shows the device as $shown', ({ userAgent, shown }) => {
    const response = LoginSessionResponseMapper.toResponse({ ...session, userAgent })

    expect(Schema.is(LoginSession)(response)).toBe(true)
    expect(response).toEqual({
      id: session.id,
      token: 'token',
      userAgent: shown,
      createdAt: '2026-11-13T08:00:00.000Z',
      expiresAt: '2026-11-20T08:00:00.000Z',
    })
  })
})
