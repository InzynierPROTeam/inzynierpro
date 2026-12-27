import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oauthAccessTokens,
  oauthConsents,
  oauthRefreshTokens,
} from '~backend/database/tables/identity.js'

const Grant = Schema.Struct({ userId: UserId, clientId: OauthClientKey })

export const makeConnectedAppStatements = (sql: SqlClient.SqlClient) => ({
  deleteConsents: SqlSchema.findAll({
    Request: Grant,
    Result: Schema.Struct({}),
    execute: ({ userId, clientId }) => sql`
      DELETE FROM ${oauthConsents}
      WHERE ${oauthConsents.userId} = ${userId}
        AND ${oauthConsents.clientId} = ${clientId}
      RETURNING 1
    `,
  }),
  deleteAccessTokens: SqlSchema.void({
    Request: Grant,
    execute: ({ userId, clientId }) => sql`
      DELETE FROM ${oauthAccessTokens}
      WHERE ${oauthAccessTokens.userId} = ${userId}
        AND ${oauthAccessTokens.clientId} = ${clientId}
    `,
  }),
  deleteRefreshTokens: SqlSchema.void({
    Request: Grant,
    execute: ({ userId, clientId }) => sql`
      DELETE FROM ${oauthRefreshTokens}
      WHERE ${oauthRefreshTokens.userId} = ${userId}
        AND ${oauthRefreshTokens.clientId} = ${clientId}
    `,
  }),
})
