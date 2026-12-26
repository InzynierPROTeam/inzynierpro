import { UserId } from '@inzpro/domain/modules/identity/user'
import { rankingSize, RankingPosition } from '@inzpro/domain/modules/rankings/ranking'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { userPeriodXp } from '~backend/database/tables/gamification.js'
import { users } from '~backend/database/tables/identity.js'
import * as Table from '~backend/runtime/database/Table.js'

import { xpPeriodKinds } from '../../domain/XpAward.js'

const totals = userPeriodXp.as('x')

const owners = users.as('u')

const rivals = userPeriodXp.as('o')

const rivalOwners = users.as('ou')

const rankedColumns = {
  userId: totals.userId,
  ...owners.pick('name', 'image', 'privateProfile'),
  xp: totals.total,
}

const listedUser = Table.select({
  isViewerRow: Table.expression(Schema.Boolean)`FALSE`,
  position: Table.expression(
    RankingPosition,
  )`(ROW_NUMBER() OVER (ORDER BY ${totals.total} DESC, ${totals.reachedAt}, ${totals.userId}))::integer`,
  ...rankedColumns,
})

const viewerPosition = Table.select({
  isViewerRow: Table.expression(Schema.Boolean)`TRUE`,
  position: Table.expression(RankingPosition)`(
    SELECT COUNT(*)
    FROM ${rivals}
    JOIN ${rivalOwners} ON ${rivalOwners.id} = ${rivals.userId}
      AND ${rivalOwners.deletionRequestedAt} IS NULL
    WHERE ${rivals.periodKind} = ${totals.periodKind}
      AND ${rivals.periodKey} = ${totals.periodKey}
      AND (
        ${rivals.total} > ${totals.total}
        OR (
          ${rivals.total} = ${totals.total}
          AND (${rivals.reachedAt}, ${rivals.userId}) < (${totals.reachedAt}, ${totals.userId})
        )
      )
  )::integer + 1`,
  ...rankedColumns,
})

const Period = Schema.Struct({ kind: Schema.Literals(xpPeriodKinds), key: Schema.String })

export const makeRankingReadStatements = (sql: SqlClient.SqlClient) => ({
  findStandings: SqlSchema.findAll({
    Request: Schema.Struct({ viewerId: UserId, ...Period.fields }),
    Result: listedUser.Result,
    execute: ({ viewerId, kind, key }) => sql`
      (
        SELECT ${listedUser.columns}
        FROM ${totals}
        JOIN ${owners} ON ${owners.id} = ${totals.userId}
          AND ${owners.deletionRequestedAt} IS NULL
        WHERE ${totals.periodKind} = ${kind}
          AND ${totals.periodKey} = ${key}
        ORDER BY ${totals.total} DESC, ${totals.reachedAt}, ${totals.userId}
        LIMIT ${rankingSize}
      )
      UNION ALL
      (
        SELECT ${viewerPosition.columns}
        FROM ${totals}
        JOIN ${owners} ON ${owners.id} = ${totals.userId}
          AND ${owners.deletionRequestedAt} IS NULL
        WHERE ${totals.userId} = ${viewerId}
          AND ${totals.periodKind} = ${kind}
          AND ${totals.periodKey} = ${key}
      )
      ORDER BY 1, 2
    `,
  }),
})
