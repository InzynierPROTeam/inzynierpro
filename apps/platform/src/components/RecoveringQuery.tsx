import {
  useQuery,
  type DefaultError,
  type QueryKey,
  type UseSuspenseQueryOptions,
} from '@tanstack/react-query'
import type React from 'react'

type RecoveringQueryProps<TQueryFnData, TError, TData, TQueryKey extends QueryKey> = {
  options: UseSuspenseQueryOptions<TQueryFnData, TError, TData, TQueryKey>
  fallback: React.ReactNode
  children: (data: TData) => React.ReactNode
}

export function RecoveringQuery<
  TQueryFnData,
  TError = DefaultError,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
>({ options, fallback, children }: RecoveringQueryProps<TQueryFnData, TError, TData, TQueryKey>) {
  const { data } = useQuery(options)

  return data === undefined ? fallback : children(data)
}
