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

export type OffsetWindow = {
  readonly orderBy: Statement.Fragment
  readonly limit: number
  readonly offset: number
}

const TotalRows = Schema.Tuple([
  Schema.Struct({
    total: Schema.Union([Schema.Int, Schema.FiniteFromString]),
  }),
])

export type OffsetSortDeclaration<Column extends string> = {
  readonly columns: Readonly<Record<Column, Statement.Fragment>>
  readonly defaultColumn: NoInfer<Column>
  readonly uniqueColumn: Statement.Fragment
  readonly defaultDirection?: SortDirection
}

export const makeOffsetPaginator = <Column extends string>(
  sql: Statement.Constructor,
  {
    columns,
    defaultColumn,
    uniqueColumn,
    defaultDirection = ascendingSort,
  }: OffsetSortDeclaration<Column>,
) => {
  const ordered = (expression: Statement.Fragment, direction: SortDirection) =>
    sql`${expression} ${sql.literal(direction === ascendingSort ? 'ASC' : 'DESC')}`

  return <Row, E, R>(
    request: OffsetPageRequest<Column>,
    query: {
      readonly select: (window: OffsetWindow) => Effect.Effect<ReadonlyArray<Row>, E, R>
      readonly count: Effect.Effect<ReadonlyArray<unknown>, E, R>
    },
  ): Effect.Effect<OffsetPage<Row>, E | Schema.SchemaError, R> =>
    Effect.gen(function* () {
      const direction = request.sortDirection ?? defaultDirection

      const orderBy = sql.csv([
        ordered(columns[request.sortBy ?? defaultColumn], direction),
        ordered(uniqueColumn, direction),
      ])

      const page = request.page ?? PageNumber.make(1)
      const limit = request.limit ?? PageLimit.make(defaultPageLimit)
      const offset = (page - 1) * limit
      const [{ total }] = yield* Schema.decodeUnknownEffect(TotalRows)(yield* query.count)
      const data = yield* query.select({ orderBy, limit, offset })

      return { data, meta: { total, page, limit, offset } }
    })
}
