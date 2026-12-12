import type { DataTableLabels } from '@inzpro/ui/components/data-table/context'
import { formatNumber } from '@inzpro/utils/number'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

type OwnLabels = Pick<DataTableLabels, 'table' | 'search' | 'empty' | 'total'>

export const dataTableLabels = (own: OwnLabels): DataTableLabels => ({
  ...own,
  columns: m['table.columns'](),
  loading: m['table.loading'](),
  error: m['table.error'](),
  retry: m['common.tryAgain'](),
  rowActions: m['table.rowActions'](),
  selectAllRows: m['table.selectAllRows'](),
  selectRow: m['table.selectRow'](),
  yes: m['table.yes'](),
  no: m['table.no'](),
  rowsPerPage: m['table.rowsPerPage'](),
  page: m['table.page'](),
  ofPages: pageCount => m['table.ofPages']({ pageCount: formatNumber(pageCount, getLocale()) }),
  previousPage: m['table.previousPage'](),
  nextPage: m['table.nextPage'](),
  selected: count => m['table.selected']({ count: formatNumber(count, getLocale()) }),
})
