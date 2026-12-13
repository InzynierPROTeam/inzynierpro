import { pageLimitOptions, PageNumber } from '@inzpro/domain/common/pagination'
import type { DataTablePageState } from '@inzpro/ui/components/data-table/use-data-table'

export const pageSearch = ({ page, pageSize }: DataTablePageState) => ({
  page: PageNumber.make(page),
  pageSize: pageLimitOptions.find(option => option === pageSize),
})
