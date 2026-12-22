import { type QueryKey, useQuery, type UseQueryOptions } from '@tanstack/react-query'
import { useHydrated } from '@tanstack/react-router'

export const useHydratedQueryData = <QueryData, QueryError, Data, Key extends QueryKey>(
  options: UseQueryOptions<QueryData, QueryError, Data, Key>,
): Data | undefined => {
  const isHydrated = useHydrated()
  const { data } = useQuery(options)

  return isHydrated ? data : undefined
}
