import { expect } from '@effect/vitest'
import {
  contentEditPermission,
  noTeamAccess,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { mcpPath } from '@inzpro/domain/modules/identity/oauth'
import { Schema } from 'effect'
import { Effect, Layer } from 'effect'
import { Digest } from 'effect/crypto'
import { connectMcpClient, initializeMcp, mcpSession } from '~backend/testing/McpClients.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { setStaffAccess, staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

const editor: UserAccess = { role: staffRole, permissions: [contentEditPermission] }

const beyondReadLimit = 700

integration('connecting an AI client', shared => {
  shared.layer(onTestDatabase(Layer.merge(staffModule, Digest.layerWebCrypto)))(it => {
    it.effect('tells an unauthenticated client where to sign in', () =>
      Effect.gen(function* () {
        const { baseUrl } = yield* staffVisitor(editor)

        const refused = yield* initializeMcp(baseUrl)

        expect(refused.status).toBe(401)
        expect(refused.headers.get('www-authenticate')).toContain(
          `/.well-known/oauth-protected-resource${mcpPath}`,
        )

        const resource = yield* Effect.promise(() =>
          fetch(`${baseUrl}/.well-known/oauth-protected-resource${mcpPath}`).then(response =>
            response
              .json()
              .then(Schema.decodeUnknownSync(Schema.Struct({ resource: Schema.String }))),
          ),
        )

        expect(resource.resource.endsWith(mcpPath)).toBe(true)

        const server = yield* Effect.promise(() =>
          fetch(`${baseUrl}/.well-known/oauth-authorization-server/api/v1/auth`).then(response =>
            response
              .json()
              .then(
                Schema.decodeUnknownSync(Schema.Struct({ registration_endpoint: Schema.String })),
              ),
          ),
        )

        expect(server.registration_endpoint).toContain('/oauth2/register')
      }),
    )

    it.effect('registers, asks for consent and answers with the account', () =>
      Effect.gen(function* () {
        const visitor = yield* staffVisitor(editor)

        const connected = yield* connectMcpClient(visitor)

        expect(connected.consentPage.pathname).toBe('/oauth/consent')

        const session = yield* mcpSession(visitor.baseUrl, connected.accessToken)
        const answered = yield* session.callTool('whoami')

        expect(answered.result).toMatchObject({
          structuredContent: {
            userId: visitor.userId,
            role: staffRole,
            permissions: [contentEditPermission],
          },
        })
      }),
    )

    it.effect('refuses an account outside the team from the next call on', () =>
      Effect.gen(function* () {
        const visitor = yield* staffVisitor(editor)
        const connected = yield* connectMcpClient(visitor)
        const session = yield* mcpSession(visitor.baseUrl, connected.accessToken)

        yield* setStaffAccess(visitor.userId, noTeamAccess)

        const refused = yield* session.send('tools/call', { name: 'whoami', arguments: {} })

        expect(refused.status).toBe(403)
      }),
    )

    it.effect('lists connected apps and ends access on disconnect', () =>
      Effect.gen(function* () {
        const visitor = yield* staffVisitor(editor)
        const other = yield* staffVisitor(editor)
        const kept = yield* connectMcpClient(visitor, 'Kept')
        const dropped = yield* connectMcpClient(visitor, 'Dropped')
        const theirs = yield* connectMcpClient(other, 'Theirs')

        const listed = yield* visitor.client.ConnectedApps.ListConnectedApps({ query: {} })

        expect(listed.data.map(app => app.name)).toEqual(['Dropped', 'Kept'])

        const clientId = OauthClientKey.make(dropped.clientId)

        yield* visitor.client.ConnectedApps.DisconnectApp({ params: { clientId } })

        const statuses = yield* Effect.forEach([dropped, kept, theirs], ({ accessToken }) =>
          Effect.map(initializeMcp(visitor.baseUrl, accessToken), response => response.status),
        )

        expect(statuses).toEqual([401, 200, 200])

        const again = yield* Effect.flip(
          visitor.client.ConnectedApps.DisconnectApp({ params: { clientId } }),
        )

        expect(again._tag).toBe('ConnectedAppNotFound')
      }),
    )

    it.effect('limits how much one account reads in a minute', () =>
      Effect.gen(function* () {
        const visitor = yield* staffVisitor(editor)
        const connected = yield* connectMcpClient(visitor)

        const statuses = yield* Effect.forEach(
          Array.from({ length: beyondReadLimit }),
          () =>
            Effect.map(
              initializeMcp(visitor.baseUrl, connected.accessToken),
              response => response.status,
            ),
          { concurrency: 'unbounded' },
        )

        expect(statuses).toContain(429)
      }),
    )
  })
})
