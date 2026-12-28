import { describe, expect, test } from 'vitest'

import { authorizationUrl, redirectTarget } from './utils'

const apiUrl = new URL('https://api.example.test')

describe('the authorization resumed after signing in', () => {
  test('keeps the request and drops its signature and the answered sign-in prompt', () => {
    const url = authorizationUrl(
      apiUrl,
      '?client_id=abc&state=xyz&prompt=login+consent&exp=1&ba_iat=2&ba_param=state&sig=s',
    )

    expect(url.href).toBe(
      'https://api.example.test/api/v1/auth/oauth2/authorize?client_id=abc&state=xyz&prompt=consent',
    )
  })

  test('leaves out a prompt that only asked to sign in', () => {
    expect(authorizationUrl(apiUrl, '?prompt=login').search).toBe('')
  })
})

test.each([
  ['https://claude.ai/api/mcp/auth_callback', 'claude.ai'],
  ['http://127.0.0.1:53111/callback', '127.0.0.1:53111'],
  ['com.example.app:/callback', 'com.example.app:/callback'],
])('the consent names where %s leads', (redirectUri, target) => {
  expect(redirectTarget(redirectUri)).toBe(target)
})
