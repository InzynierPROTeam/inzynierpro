import { Schema } from 'effect'

export const defaultPageLimit = 20
export const maximumPageLimit = 100
export const pageLimitOptions = [10, defaultPageLimit, 50] as const

export const PageLimit = Schema.Int.check(
  Schema.isBetween({ minimum: 1, maximum: maximumPageLimit }),
).pipe(Schema.brand('PageLimit'))

export type PageLimit = typeof PageLimit.Type

export const maximumPageNumber = Math.floor(Number.MAX_SAFE_INTEGER / maximumPageLimit)

export const PageNumber = Schema.Int.check(
  Schema.isBetween({ minimum: 1, maximum: maximumPageNumber }),
).pipe(Schema.brand('PageNumber'))

export type PageNumber = typeof PageNumber.Type

const maxCursorLength = 512

export const Cursor = Schema.NonEmptyString.check(Schema.isMaxLength(maxCursorLength)).pipe(
  Schema.brand('Cursor'),
)

export type Cursor = typeof Cursor.Type

export const ascendingSort = 'asc'
export const descendingSort = 'desc'
export const sortDirections = [ascendingSort, descendingSort] as const

export const SortDirection = Schema.Literals(sortDirections)

export type SortDirection = typeof SortDirection.Type

export const CursorPaginationMeta = Schema.Struct({
  nextCursor: Schema.optional(Cursor),
  hasMore: Schema.Boolean,
})

export type CursorPaginationMeta = typeof CursorPaginationMeta.Type

export const OffsetPaginationMeta = Schema.Struct({
  total: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  page: PageNumber,
  limit: PageLimit,
  offset: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
})

export type OffsetPaginationMeta = typeof OffsetPaginationMeta.Type

export type CursorPage<A> = {
  readonly data: ReadonlyArray<A>
  readonly meta: CursorPaginationMeta
}

export type OffsetPage<A> = {
  readonly data: ReadonlyArray<A>
  readonly meta: OffsetPaginationMeta
}
