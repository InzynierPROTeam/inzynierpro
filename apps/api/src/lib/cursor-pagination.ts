import {
  Cursor,
  defaultPageLimit,
  type PageLimit,
  ascendingSort,
} from '@inzpro/domain/common/pagination'
import { type Array as Arr, Data, Effect, Schema } from 'effect'
import type { Statement } from 'effect/sql'

export type CursorPageRequest = {
  readonly cursor?: Cursor | undefined
  readonly limit?: PageLimit | undefined
}

export type CursorPage<A> = {
  readonly data: ReadonlyArray<A>
  readonly meta: { readonly hasMore: boolean; readonly nextCursor?: Cursor | undefined }
}

export class InvalidCursor extends Data.TaggedError('InvalidCursor') {}

type CursorKey = Schema.Top & {
  readonly DecodingServices: never
  readonly EncodingServices: never
}

export const cursorCodec = <S extends CursorKey>(key: S) =>
  Schema.StringFromBase64Url.pipe(Schema.decodeTo(Schema.fromJsonString(key)))

export const encodeCursor =
  <S extends CursorKey>(key: S) =>
  (value: S['Type']): Cursor =>
    Schema.decodeSync(Cursor)(Schema.encodeSync(cursorCodec(key))(value))

export const decodeCursor = <S extends CursorKey>(key: S, cursor: Cursor | undefined) =>
  cursor === undefined
    ? Effect.undefined
    : Schema.decodeEffect(cursorCodec(key))(cursor).pipe(Effect.mapError(() => new InvalidCursor()))

export const makeCursorPage = <A>(
  rows: ReadonlyArray<A>,
  limit: number,
  cursorOf: (row: A) => Cursor,
): CursorPage<A> => {
  const hasMore = rows.length > limit
  const data = hasMore ? rows.slice(0, limit) : rows
  const last = data[data.length - 1]

  return {
    data,
    meta: { hasMore, nextCursor: hasMore && last !== undefined ? cursorOf(last) : undefined },
  }
}

export const mapCursorPage = <A, B>(page: CursorPage<A>, f: (item: A) => B): CursorPage<B> => ({
  ...page,
  data: page.data.map(f),
})

export type SortDirection = 'asc' | 'desc'

type KeyFields = {
  readonly [field: string]: Schema.Top & {
    readonly DecodingServices: never
    readonly EncodingServices: never
  }
}

export type KeysetColumn<F extends KeyFields> = readonly [
  field: Extract<keyof Schema.Struct.Encoded<F>, string>,
  expression: Statement.Fragment,
  direction: SortDirection,
]

export type KeysetWindow = {
  readonly after: Statement.Fragment
  readonly orderBy: Statement.Fragment
  readonly limit: number
}

type KeysetDeclaration<
  F extends KeyFields,
  Request extends Schema.Constraint,
  Result extends Schema.Constraint,
> = {
  readonly Request: Request
  readonly Result: Result
  readonly key: Schema.Struct<F>
  readonly order: Arr.NonEmptyReadonlyArray<KeysetColumn<F>>
  readonly rows: (params: Request['Encoded'], window: KeysetWindow) => Statement.Statement<unknown>
}

export const cursorQuery = <
  F extends KeyFields,
  Request extends Schema.Constraint,
  Result extends Schema.Constraint & { readonly Type: Schema.Struct.Type<F> },
>(
  sql: Statement.Constructor,
  { Request, Result, key, order, rows }: KeysetDeclaration<F, Request, Result>,
) => {
  const encodeParams = Schema.encodeEffect(Request)
  const decodeRows = Schema.decodeUnknownEffect(Schema.Array(Result))
  const writeCursor = encodeCursor(key)
  const encodeKey = Schema.encodeSync(key)
  const [, , firstDirection] = order[0]
  const sameDirection = order.every(([, , direction]) => direction === firstDirection)

  const comparison = (direction: SortDirection) =>
    sql.literal(direction === ascendingSort ? '>' : '<')

  const orderBy = sql.csv(
    order.map(
      ([, expression, direction]) =>
        sql`${expression} ${sql.literal(direction === ascendingSort ? 'ASC' : 'DESC')}`,
    ),
  )

  const after = (cursor: Schema.Struct.Encoded<F>) => {
    const values = order.map(([field]) => cursor[field])

    if (order.length === 1) {
      const [[, expression, direction]] = order

      return sql`${expression} ${comparison(direction)} ${values[0]}`
    }

    if (sameDirection) {
      return sql`(${sql.csv(order.map(([, expression]) => expression))}) ${comparison(firstDirection)} (${sql.csv(values.map(value => sql`${value}`))})`
    }

    return sql.or(
      order.map(([, expression, direction], index) =>
        sql.and([
          ...order
            .slice(0, index)
            .map(([, previous], previousIndex) => sql`${previous} = ${values[previousIndex]}`),
          sql`${expression} ${comparison(direction)} ${values[index]}`,
        ]),
      ),
    )
  }

  return (params: Request['Type'], page: CursorPageRequest) =>
    Effect.gen(function* () {
      const limit = page.limit ?? defaultPageLimit
      const cursor = yield* decodeCursor(key, page.cursor)

      const found = yield* rows(yield* encodeParams(params), {
        after: cursor === undefined ? sql`true` : after(encodeKey(cursor)),
        orderBy,
        limit: limit + 1,
      })

      return makeCursorPage(yield* decodeRows(found), limit, writeCursor)
    })
}
