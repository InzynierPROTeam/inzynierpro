import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { descendingSort } from '@inzpro/domain/common/pagination'
import {
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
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
      Request: GuidelinesKind,
      Result: summary.Result,
      sort: {
        columns: { [numberColumn]: editorialGuidelineVersions.number },
        defaultColumn: numberColumn,
        uniqueColumn: editorialGuidelineVersions.number,
        defaultDirection: descendingSort,
      },
      rows: kind => sql`
        SELECT ${summary.columns} FROM ${versions}
        WHERE ${editorialGuidelineVersions.kind} = ${kind}
      `,
    }),
    findLatest: SqlSchema.findOneOption({
      Request: GuidelinesKind,
      Result: version.Result,
      execute: kind => sql`
        SELECT ${version.columns} FROM ${versions}
        WHERE ${editorialGuidelineVersions.kind} = ${kind}
        ORDER BY ${editorialGuidelineVersions.number} DESC
        LIMIT 1
      `,
    }),
    find: SqlSchema.findOneOption({
      Request: Schema.Struct({ kind: GuidelinesKind, number: GuidelinesVersionNumber }),
      Result: version.Result,
      execute: ({ kind, number }) => sql`
        SELECT ${version.columns} FROM ${versions}
        WHERE ${editorialGuidelineVersions.kind} = ${kind}
          AND ${editorialGuidelineVersions.number} = ${number}
      `,
    }),
  }
}
