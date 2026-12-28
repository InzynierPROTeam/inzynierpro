import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { type SqlClient } from 'effect/sql'
import { oauthClients, oauthConsents } from '~backend/database/tables/identity.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const connectedAtColumn = 'connectedAt'

const connectedApp = Table.select({
  clientId: Table.expression(OauthClientKey)`${oauthConsents.clientId}`,
  name: oauthClients.name,
  connectedAt: Table.expression(DateTimeUtc)`${oauthConsents.createdAt}`,
})

export const makeConnectedAppReadStatements = (sql: SqlClient.SqlClient) => ({
  paginate: offsetQuery(sql, {
    Request: UserId,
    Result: connectedApp.Result,
    sort: {
      columns: { [connectedAtColumn]: oauthConsents.createdAt },
      defaultColumn: connectedAtColumn,
      uniqueColumn: oauthConsents.id,
      defaultDirection: descendingSort,
    },
    rows: userId => sql`
      SELECT ${connectedApp.columns}
      FROM ${oauthConsents}
      JOIN ${oauthClients} ON ${oauthClients.clientId} = ${oauthConsents.clientId}
      WHERE ${oauthConsents.userId} = ${userId}
    `,
  }),
})
