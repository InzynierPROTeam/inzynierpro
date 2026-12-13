import { pageLimitOptions } from '@inzpro/domain/common/pagination'
import { Button } from '@inzpro/ui/components/button'
import { DataTableActionsHeader } from '@inzpro/ui/components/data-table/cells'
import { dataTableActionsColumn } from '@inzpro/ui/components/data-table/columns'
import { DataTableContent, DataTableRows } from '@inzpro/ui/components/data-table/data-table'
import {
  DataTablePageButtons,
  DataTablePageJump,
  DataTablePageSize,
  DataTablePagination,
  DataTableTotal,
} from '@inzpro/ui/components/data-table/pagination'
import {
  DataTableEmpty,
  DataTableError,
  DataTableLoading,
} from '@inzpro/ui/components/data-table/states'
import type { UseQueryResult } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { QueryBoundary } from '~admin/components/QueryBoundary'
import { m } from '~admin/paraglide/messages.js'

type DefaultDataTableContentProps<Response, Failure extends Error> = {
  query: UseQueryResult<Response, Failure>
}

export function DefaultDataTableContent<
  Response extends { readonly data: ReadonlyArray<unknown> },
  Failure extends Error,
>({ query }: DefaultDataTableContentProps<Response, Failure>) {
  return (
    <DataTableContent aria-busy={query.isFetching}>
      <QueryBoundary
        query={query}
        loadingFallback={<DataTableLoading />}
        errorFallback={({ reset }) => <DataTableError onRetry={reset} />}
        noDataFallback={<DataTableEmpty />}
        isDataEmpty={response => response.data.length === 0}
      >
        {() => <DataTableRows />}
      </QueryBoundary>
    </DataTableContent>
  )
}

export const DefaultDataTablePagination = () => (
  <DataTablePagination>
    <DataTableTotal />
    <DataTablePageSize options={pageLimitOptions} />
    <DataTablePageJump />
    <DataTablePageButtons />
  </DataTablePagination>
)

export const actionsColumn = {
  ...dataTableActionsColumn,
  header: () => <DataTableActionsHeader />,
}

type TableDetailsLinkProps = { link: React.ReactElement }

export const TableDetailsLink = ({ link }: TableDetailsLinkProps) => (
  <Button
    variant="ghost"
    size="icon-sm"
    render={link}
    aria-label={m['table.viewDetails']()}
  >
    <ChevronRight />
  </Button>
)
