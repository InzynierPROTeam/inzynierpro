import {
  defaultPageLimit,
  PageLimit,
  PageNumber,
  pageLimitOptions,
} from '@inzpro/domain/common/pagination'
import type { DataTablePageState } from '@inzpro/ui/components/data-table/use-data-table'
import { Schema } from 'effect'

export const PageSearch = Schema.Struct({
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(Schema.Literals(pageLimitOptions)),
})

export type PageSearch = typeof PageSearch.Type

export const pageQuery = ({
  page = PageNumber.make(1),
  pageSize = defaultPageLimit,
}: PageSearch) => ({
  page,
  limit: PageLimit.make(pageSize),
})

export const clientPage = <Row>(
  rows: ReadonlyArray<Row>,
  { page, limit }: ReturnType<typeof pageQuery>,
) => ({ data: rows.slice((page - 1) * limit, page * limit), meta: { total: rows.length } })

export const pageSearch = ({ page, pageSize }: DataTablePageState) => ({
  page: PageNumber.make(page),
  pageSize: pageLimitOptions.find(option => option === pageSize),
})
