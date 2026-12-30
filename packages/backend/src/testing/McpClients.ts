import { mcpPath, oauthScopes } from '@inzpro/domain/modules/identity/oauth'
import { Effect, Schema } from 'effect'
import { SecureRandom, Digest } from 'effect/crypto'
import { Base64Url } from 'effect/encoding'

import { platformOrigin, type signedInVisitor } from './TestVisitor.js'

type Visitor = Effect.Success<typeof signedInVisitor>

const redirectUri = 'http://127.0.0.1:9/callback'
const authPath = '/api/v1/auth/oauth2'
const protocolVersion = '2025-06-18'
const eventPrefix = 'data:'

const Registration = Schema.Struct({ client_id: Schema.String })
const Redirection = Schema.Struct({ url: Schema.String })
const Tokens = Schema.Struct({ access_token: Schema.String, refresh_token: Schema.String })

const RpcResponse = Schema.Struct({
  id: Schema.Finite,
  result: Schema.optional(Schema.Unknown),
  error: Schema.optional(Schema.Struct({ code: Schema.Finite, message: Schema.String })),
})

const decodeRpcResponse = Schema.decodeUnknownEffect(Schema.fromJsonString(RpcResponse))

const json = <S extends Schema.Top>(response: Response, schema: S) =>
  Effect.flatMap(
    Effect.promise(() => response.json()),
    Schema.decodeUnknownEffect(schema),
  )

export const connectMcpClient = Effect.fnUntraced(function* (
  { baseUrl, jar }: Visitor,
  clientName: string = 'Test client',
) {
  const secureRandom = yield* SecureRandom.SecureRandom
  const digest = yield* Digest.Digest
  const verifier = `${yield* secureRandom.uuidV7()}${yield* secureRandom.uuidV7()}`

  const challenge = Base64Url.encode(
    yield* digest.digest(Digest.sha256, new TextEncoder().encode(verifier)),
  )

  const registered = yield* Effect.promise(() =>
    jar.fetch(`${baseUrl}${authPath}/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        client_name: clientName,
        redirect_uris: [redirectUri],
        token_endpoint_auth_method: 'none',
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
      }),
    }),
  )

  const { client_id: clientId } = yield* json(registered, Registration)

  const query = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: oauthScopes.join(' '),
    state: verifier,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  })

  const authorized = yield* Effect.promise(() =>
    jar.fetch(`${baseUrl}${authPath}/authorize?${query}`),
  )

  const consentPage = new URL((yield* json(authorized, Redirection)).url)

  const consented = yield* Effect.promise(() =>
    jar.fetch(`${baseUrl}${authPath}/consent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: platformOrigin },
      body: JSON.stringify({ accept: true, oauth_query: consentPage.search.slice(1) }),
    }),
  )

  const { url } = yield* json(consented, Redirection)

  const exchanged = yield* Effect.promise(() =>
    jar.fetch(`${baseUrl}${authPath}/token`, {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        redirect_uri: redirectUri,
        code: new URL(url).searchParams.get('code') ?? '',
        code_verifier: verifier,
      }),
    }),
  )

  const tokens = yield* json(exchanged, Tokens)

  return {
    clientId,
    consentPage,
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
  }
})

type Message = {
  readonly method: string
  readonly params?: Schema.JsonObject
  readonly id?: number
}

const messageHeaders = (accessToken: string | undefined, sessionId: string | undefined) => {
  const headers = new Headers({
    'content-type': 'application/json',
    accept: 'application/json, text/event-stream',
  })

  if (accessToken !== undefined) {
    headers.set('authorization', `Bearer ${accessToken}`)
  }

  if (sessionId !== undefined) {
    headers.set('mcp-session-id', sessionId)
    headers.set('mcp-protocol-version', protocolVersion)
  }

  return headers
}

const postMessage = (
  baseUrl: string,
  accessToken: string | undefined,
  message: Message,
  sessionId?: string,
) =>
  Effect.promise(() =>
    fetch(`${baseUrl}${mcpPath}`, {
      method: 'POST',
      headers: messageHeaders(accessToken, sessionId),
      body: JSON.stringify({ jsonrpc: '2.0', ...message }),
    }),
  )

export const initializeMcp = (baseUrl: string, accessToken?: string) =>
  postMessage(baseUrl, accessToken, {
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion,
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0.0' },
    },
  })

export const mcpSession = Effect.fnUntraced(function* (baseUrl: string, accessToken: string) {
  const initialized = yield* initializeMcp(baseUrl, accessToken)
  const sessionId = initialized.headers.get('mcp-session-id') ?? ''

  yield* postMessage(baseUrl, accessToken, { method: 'notifications/initialized' }, sessionId)

  const send = (method: string, params?: Schema.JsonObject) =>
    postMessage(baseUrl, accessToken, { id: 2, method, params }, sessionId)

  const request = Effect.fnUntraced(function* (method: string, params?: Schema.JsonObject) {
    const response = yield* send(method, params)
    const body = yield* Effect.promise(() => response.text())

    const payload = body.startsWith('{')
      ? body
      : (body
          .split('\n')
          .find(line => line.startsWith(eventPrefix))
          ?.slice(eventPrefix.length) ?? '')

    return yield* decodeRpcResponse(payload)
  })

  return {
    send,
    request,
    callTool: (name: string, args: Schema.JsonObject = {}) =>
      request('tools/call', { name, arguments: args }),
  }
})
