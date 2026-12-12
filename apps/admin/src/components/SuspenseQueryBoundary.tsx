import { Button } from '@inzpro/ui/components/button'
import {
  SuspenseQuery as SuspenseQueryBase,
  SuspenseQueryWrapper as SuspenseQueryWrapperBase,
  type ErrorFallbackProps,
  type SuspenseQueryProps,
  type SuspenseQueryWrapperProps,
} from '@inzpro/ui/components/containers/suspense-query-boundary'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import type { DefaultError, QueryKey } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CircleAlert, Inbox } from 'lucide-react'
import { Icon } from '~admin/components/Icon'
import { m } from '~admin/paraglide/messages.js'

export const DefaultLoadingFallback = () => (
  <Icon
    name="Logo"
    role="status"
    aria-label={m['common.loading']()}
    suppressHydrationWarning
    className="fixed top-1/2 left-1/2 size-12 -translate-x-1/2 -translate-y-1/2 animate-pulse"
  />
)

export const DefaultNoDataFallback = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Inbox />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>{m['noData.title']()}</EmptyTitle>
      <EmptyDescription>{m['noData.description']()}</EmptyDescription>
    </EmptyHeader>
  </Empty>
)

export const DefaultErrorFallback = ({ reset }: ErrorFallbackProps) => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleAlert />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>{m['errors.title']()}</EmptyTitle>
      <EmptyDescription>{m['errors.description']()}</EmptyDescription>
    </EmptyHeader>
    <EmptyContent className="flex-row justify-center">
      <Button onClick={reset}>{m['common.tryAgain']()}</Button>
      <Button
        variant="outline"
        render={<Link to="/" />}
      >
        {m['common.goHome']()}
      </Button>
    </EmptyContent>
  </Empty>
)

export function SuspenseQueryWrapper({ errorFallback, ...props }: SuspenseQueryWrapperProps) {
  return (
    <SuspenseQueryWrapperBase
      errorFallback={errorFallback ?? (props => <DefaultErrorFallback {...props} />)}
      {...props}
    />
  )
}

export function SuspenseQuery<
  TQueryFnData,
  TError = DefaultError,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
  TIsDataEmpty extends (data: TData) => boolean = (data: TData) => boolean,
>({
  noDataFallback,
  ...props
}: SuspenseQueryProps<TQueryFnData, TError, TData, TQueryKey, TIsDataEmpty>) {
  return (
    <SuspenseQueryBase
      noDataFallback={noDataFallback === undefined ? <DefaultNoDataFallback /> : noDataFallback}
      {...props}
    />
  )
}
