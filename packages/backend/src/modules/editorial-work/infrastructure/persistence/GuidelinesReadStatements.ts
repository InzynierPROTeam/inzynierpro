import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { editorialGuidelineVersions } from '~backend/database/tables/editorial-work.js'
import { users } from '~backend/database/tables/identity.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const numberColumn = 'number'

const summaryColumns = {
  number: editorialGuidelineVersions.number,
  changeNote: editorialGuidelineVersions.changeNote,
  authorName: Table.expression(Schema.OptionFromNullOr(Schema.String))`${users.name}`,
  createdAt: Table.expression(DateTimeUtc)`${editorialGuidelineVersions.createdAt}`,
}

const summary = Table.select(summaryColumns)

const version = Table.select({ ...summaryColumns, content: editorialGuidelineVersions.content })

export const makeGuidelinesReadStatements = (sql: SqlClient.SqlClient) => {
  const versions = sql`
    ${editorialGuidelineVersions}
    LEFT JOIN ${users} ON ${users.id} = ${editorialGuidelineVersions.authorId}
  `

  return {
    paginate: offsetQuery(sql, {
      Request: Schema.Void,
      Result: summary.Result,
      sort: {
        columns: { [numberColumn]: editorialGuidelineVersions.number },
        defaultColumn: numberColumn,
        uniqueColumn: editorialGuidelineVersions.number,
        defaultDirection: descendingSort,
      },
      rows: () => sql`SELECT ${summary.columns} FROM ${versions}`,
    }),
    findLatest: SqlSchema.findOneOption({
      Request: Schema.Void,
      Result: version.Result,
      execute: () => sql`
        SELECT ${version.columns} FROM ${versions}
        ORDER BY ${editorialGuidelineVersions.number} DESC
        LIMIT 1
      `,
    }),
    find: SqlSchema.findOneOption({
      Request: GuidelinesVersionNumber,
      Result: version.Result,
      execute: number => sql`
        SELECT ${version.columns} FROM ${versions}
        WHERE ${editorialGuidelineVersions.number} = ${number}
      `,
    }),
  }
}
