import {
  ascendingSort,
  defaultPageLimit,
  PageLimit,
  PageNumber,
  type SortDirection,
} from '@inzpro/domain/common/pagination'
import { Effect, Schema } from 'effect'
import type { Statement } from 'effect/sql'

export type OffsetPageRequest<Column extends string> = {
  readonly page?: PageNumber | undefined
  readonly limit?: PageLimit | undefined
  readonly sortBy?: Column | undefined
  readonly sortDirection?: SortDirection | undefined
}

export type OffsetPage<A> = {
  readonly data: ReadonlyArray<A>
  readonly meta: {
    readonly total: number
    readonly page: PageNumber
    readonly limit: PageLimit
    readonly offset: number
  }
}

export const mapOffsetPage = <A, B>(page: OffsetPage<A>, f: (item: A) => B): OffsetPage<B> => ({
  ...page,
  data: page.data.map(f),
})

export const offsetWindow = (request: OffsetPageRequest<string>) => {
  const page = request.page ?? PageNumber.make(1)
  const limit = request.limit ?? PageLimit.make(defaultPageLimit)

  return { page, limit, offset: (page - 1) * limit }
}

type PageExtent = {
  readonly counted: number
  readonly offset: number
  readonly limit: number
  readonly rows: number
}

export const totalMatching = ({ counted, offset, limit, rows }: PageExtent) => {
  if (rows === 0) {
    return Math.min(counted, offset)
  }

  return rows < limit ? offset + rows : Math.max(counted, offset + rows)
}

const TotalRows = Schema.Tuple([Schema.Struct({ total: Schema.Int })])

export type OffsetSortDeclaration<Column extends string> = {
  readonly columns: Readonly<Record<Column, Statement.Fragment>>
  readonly defaultColumn: NoInfer<Column>
  readonly uniqueColumn: Statement.Fragment
  readonly defaultDirection?: SortDirection
}

type OffsetDeclaration<
  Request extends Schema.Constraint,
  Result extends Schema.Constraint,
  Column extends string,
> = {
  readonly Request: Request
  readonly Result: Result
  readonly sort: OffsetSortDeclaration<Column>
  readonly rows: (params: Request['Encoded']) => Statement.Statement<unknown>
}

export const offsetQuery = <
  Request extends Schema.Constraint,
  Result extends Schema.Constraint,
  Column extends string,
>(
  sql: Statement.Constructor,
  { Request, Result, sort, rows }: OffsetDeclaration<Request, Result, Column>,
) => {
  const encodeParams = Schema.encodeEffect(Request)
  const decodeTotal = Schema.decodeUnknownEffect(TotalRows)
  const decodeRows = Schema.decodeUnknownEffect(Schema.Array(Result))
  const { columns, defaultColumn, uniqueColumn, defaultDirection = ascendingSort } = sort

  const ordered = (expression: Statement.Fragment, direction: SortDirection) =>
    sql`${expression} ${sql.literal(direction === ascendingSort ? 'ASC' : 'DESC')}`

  return (params: Request['Type'], request: OffsetPageRequest<Column>) =>
    Effect.gen(function* () {
      const direction = request.sortDirection ?? defaultDirection

      const orderBy = sql.csv([
        ordered(columns[request.sortBy ?? defaultColumn], direction),
        ordered(uniqueColumn, direction),
      ])

      const { page, limit, offset } = offsetWindow(request)
      const matching = rows(yield* encodeParams(params))

      const [counted, found] = yield* Effect.all(
        [
          sql`SELECT COUNT(*)::integer AS total FROM (${matching}) AS matching`,
          sql`${matching} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`,
        ],
        { concurrency: 'unbounded' },
      )

      const [{ total: countedRows }] = yield* decodeTotal(counted)
      const data = yield* decodeRows(found)
      const total = totalMatching({ counted: countedRows, offset, limit, rows: data.length })

      return { data, meta: { total, page, limit, offset } }
    })
}
