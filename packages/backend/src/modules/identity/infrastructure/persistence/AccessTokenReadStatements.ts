import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { oauthAccessTokens, users } from '~backend/database/tables/identity.js'
import * as Table from '~backend/runtime/database/Table.js'

const accessToken = Table.select({
  ...oauthAccessTokens.pick('clientId', 'scopes', 'expiresAt'),
  userId: users.id,
  revokedAt: oauthAccessTokens.revoked,
  ...users.pick('deletionRequestedAt'),
})

export const makeAccessTokenReadStatements = (sql: SqlClient.SqlClient) => ({
  findByHash: SqlSchema.findOneOption({
    Request: Schema.String,
    Result: accessToken.Result,
    execute: tokenHash => sql`
      SELECT ${accessToken.columns}
      FROM ${oauthAccessTokens}
      JOIN ${users} ON ${users.id} = ${oauthAccessTokens.userId}
      WHERE ${oauthAccessTokens.token} = ${tokenHash}
    `,
  }),
})
