import { expect, type Page } from '@playwright/test'
import { Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Base64Url } from 'effect/encoding'
import { apiUrl } from '~e2e/environment'
import { uniqueAddress } from '~e2e/fixtures/shared/auth'

const redirectUri = 'http://127.0.0.1:9/callback'
const authUrl = `${apiUrl}/api/v1/auth/oauth2`
const protocolVersion = '2025-06-18'

const Registration = Schema.Struct({ client_id: Schema.String })
const Tokens = Schema.Struct({ access_token: Schema.String })

const ToolAnswer = Schema.fromJsonString(
  Schema.Struct({ result: Schema.Struct({ structuredContent: Schema.Unknown }) }),
)

const challengeOf = async (verifier: string) =>
  Base64Url.encode(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
  )

export const approveClient = async (page: Page) => {
  const verifier = `${SecureRandom.uuidV7Unsafe()}${SecureRandom.uuidV7Unsafe()}`

  const registered = await fetch(`${authUrl}/register`, {
    method: 'POST',
    headers: { 'x-forwarded-for': uniqueAddress(), 'content-type': 'application/json' },
    body: JSON.stringify({
      client_name: 'Klient testowy',
      redirect_uris: [redirectUri],
      token_endpoint_auth_method: 'none',
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
    }),
  })

  const { client_id: clientId } = Schema.decodeUnknownSync(Registration)(await registered.json())

  const query = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'mcp offline_access',
    state: verifier,
    code_challenge: await challengeOf(verifier),
    code_challenge_method: 'S256',
  })

  await page.route(`${redirectUri}**`, route => route.fulfill({ body: 'Connected' }))
  await page.goto(`${authUrl}/authorize?${query}`)

  const returned = page.waitForRequest(request => request.url().startsWith(redirectUri))
  await page.getByRole('button', { name: 'Zezwól' }).click()
  const code = new URL((await returned).url()).searchParams.get('code') ?? ''

  const exchanged = await fetch(`${authUrl}/token`, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: clientId,
      redirect_uri: redirectUri,
      code,
      code_verifier: verifier,
    }),
  })

  return Schema.decodeUnknownSync(Tokens)(await exchanged.json()).access_token
}

type Message = {
  readonly method: string
  readonly params?: Schema.JsonObject
  readonly id?: number
}

export const callTool = async (accessToken: string, name: string, args: Schema.JsonObject) => {
  let sessionId = ''

  const send = async (message: Message) => {
    const headers = new Headers({
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${accessToken}`,
      'mcp-protocol-version': protocolVersion,
    })

    if (sessionId) {
      headers.set('mcp-session-id', sessionId)
    }

    const response = await fetch(`${apiUrl}/mcp`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ jsonrpc: '2.0', ...message }),
    })

    expect(response.ok, await response.clone().text()).toBe(true)
    sessionId ||= response.headers.get('mcp-session-id') ?? ''

    return response.text()
  }

  await send({
    id: 1,
    method: 'initialize',
    params: { protocolVersion, capabilities: {}, clientInfo: { name: 'e2e', version: '1' } },
  })
  await send({ method: 'notifications/initialized' })

  const body = await send({ id: 2, method: 'tools/call', params: { name, arguments: args } })

  const payload = body.startsWith('{')
    ? body
    : (body
        .split('\n')
        .find(line => line.startsWith('data:'))
        ?.slice('data:'.length) ?? '')

  return Schema.decodeSync(ToolAnswer)(payload).result.structuredContent
}
