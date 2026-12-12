import type { ErrorFallbackProps } from '@inzpro/ui/components/containers/suspense-query-boundary'
import type { UseQueryResult } from '@tanstack/react-query'

type QueryBoundaryProps<Data, Failure extends Error> = {
  query: UseQueryResult<Data, Failure>
  loadingFallback: React.ReactNode
  errorFallback: (props: ErrorFallbackProps) => React.ReactNode
  noDataFallback: React.ReactNode
  isDataEmpty: (data: Data) => boolean
  children: (data: Data) => React.ReactNode
}

export function QueryBoundary<Data, Failure extends Error>({
  query,
  loadingFallback,
  errorFallback,
  noDataFallback,
  isDataEmpty,
  children,
}: QueryBoundaryProps<Data, Failure>) {
  if (query.isError) {
    return errorFallback({ error: query.error, reset: () => void query.refetch() })
  }

  if (query.isPending) {
    return loadingFallback
  }

  return isDataEmpty(query.data) ? noDataFallback : children(query.data)
}
