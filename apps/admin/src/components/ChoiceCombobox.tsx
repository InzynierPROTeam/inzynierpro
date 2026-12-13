import type { OffsetPaginationMeta } from '@inzpro/api-contracts/utils/pagination'
import { PageNumber } from '@inzpro/domain/common/pagination'
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@inzpro/ui/components/combobox'
import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import type { DefaultError, QueryKey, UseSuspenseQueryOptions } from '@tanstack/react-query'
import { createContext, use, useId, useState } from 'react'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { useDebouncedSearch } from '~admin/hooks/useDebouncedSearch'
import { m } from '~admin/paraglide/messages.js'

export type ChoicePage = {
  data: readonly { value: string; label: string; description?: string }[]
  meta: typeof OffsetPaginationMeta.Type
}

export type ChoiceRequest = { search: string | undefined; page: PageNumber }

type ChoiceComboboxContextValue = ReturnType<typeof useDebouncedSearch> & {
  trigger: HTMLButtonElement | null
  setTrigger: (trigger: HTMLButtonElement | null) => void
  page: PageNumber
  setPage: (page: number) => void
}

const ChoiceComboboxContext = createContext<ChoiceComboboxContextValue | null>(null)

const useChoiceCombobox = () => {
  const context = use(ChoiceComboboxContext)

  if (!context) {
    throw new Error('ChoiceCombobox parts must be used inside <ChoiceCombobox>.')
  }

  return context
}

type ComboboxQueryChange = NonNullable<
  React.ComponentProps<typeof Combobox<string>>['onQueryChange']
>

type ComboboxOpenChange = NonNullable<React.ComponentProps<typeof Combobox<string>>['onOpenChange']>

type ChoiceComboboxProps = {
  value: string
  onValueChange: (value: string) => void
  disabled?: boolean
  children: React.ReactNode
}

export const ChoiceCombobox: React.FC<ChoiceComboboxProps> = ({
  value,
  onValueChange,
  disabled,
  children,
}) => {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null)
  const search = useDebouncedSearch()
  const [page, setPage] = useState(PageNumber.make(1))

  const changeSearch = (query: string) => {
    search.onQueryChange(query)
    setPage(PageNumber.make(1))
  }

  const refuseLabelAsQuery: ComboboxQueryChange = (query, details) => {
    if (details.reason === 'input-change') {
      changeSearch(query)

      return
    }

    details.cancel()
  }

  const finishOnClose: ComboboxOpenChange = (open, { reason }) => {
    if (open) {
      return
    }

    changeSearch('')

    if (reason === 'item-press' || reason === 'escape-key') {
      trigger?.focus()
    }
  }

  return (
    <ChoiceComboboxContext
      value={{
        ...search,
        onQueryChange: changeSearch,
        trigger,
        setTrigger,
        page,
        setPage: next => setPage(PageNumber.make(next)),
      }}
    >
      <Combobox<string>
        value={value}
        onValueChange={next => next !== null && next !== value && onValueChange(next)}
        query={search.query}
        onQueryChange={refuseLabelAsQuery}
        onOpenChange={finishOnClose}
        filter={false}
        disabled={disabled}
      >
        {children}
      </Combobox>
    </ChoiceComboboxContext>
  )
}

type ChoiceComboboxTriggerProps = Omit<React.ComponentProps<typeof ComboboxTrigger>, 'ref'>

export const ChoiceComboboxTrigger: React.FC<ChoiceComboboxTriggerProps> = ({
  children,
  ...props
}) => {
  const { setTrigger } = useChoiceCombobox()
  const valueId = useId()

  return (
    <ComboboxTrigger
      ref={setTrigger}
      aria-describedby={valueId}
      {...props}
    >
      <span
        id={valueId}
        className="flex min-w-0 flex-1 text-start"
      >
        {children}
      </span>
    </ComboboxTrigger>
  )
}

type ChoiceComboboxContentProps = {
  searchLabel: string
  children: React.ReactNode
}

export const ChoiceComboboxContent: React.FC<ChoiceComboboxContentProps> = ({
  searchLabel,
  children,
}) => {
  const { trigger } = useChoiceCombobox()

  return (
    <ComboboxContent
      anchor={trigger}
      className="w-[max(var(--anchor-width),--spacing(80))]"
    >
      <ComboboxInput
        autoFocus
        aria-label={searchLabel}
        placeholder={searchLabel}
        maxLength={150}
      />
      {children}
    </ComboboxContent>
  )
}

const ChoiceResultsSkeleton = () => (
  <div
    role="status"
    aria-label={m['common.loading']()}
    className="flex flex-col gap-2 px-3 py-2"
  >
    <Skeleton className="h-5 w-3/4" />
    <Skeleton className="h-5 w-1/2" />
    <Skeleton className="h-5 w-2/3" />
  </div>
)

const ChoiceResultsEmpty = () => (
  <Empty className="p-4">
    <EmptyHeader>
      <EmptyTitle>{m['common.noMatches']()}</EmptyTitle>
    </EmptyHeader>
  </Empty>
)

type ChoiceResultsProps<TQueryFnData, TError, TQueryKey extends QueryKey> = {
  options: (
    request: ChoiceRequest,
  ) => UseSuspenseQueryOptions<TQueryFnData, TError, ChoicePage, TQueryKey>
  children?: React.ReactNode
}

export function ChoiceComboboxResults<
  TQueryFnData,
  TError = DefaultError,
  TQueryKey extends QueryKey = QueryKey,
>({ options, children }: ChoiceResultsProps<TQueryFnData, TError, TQueryKey>) {
  const { query, waiting, page, setPage } = useChoiceCombobox()
  const search = query.trim() || undefined

  const list = (results: React.ReactNode) => (
    <ComboboxList>
      {!search && children}
      {results}
    </ComboboxList>
  )

  if (waiting) {
    return list(<ChoiceResultsSkeleton />)
  }

  return (
    <SuspenseQueryWrapper
      key={`${search}:${page}`}
      fallback={list(<ChoiceResultsSkeleton />)}
    >
      <SuspenseQuery
        options={options({ search, page })}
        isDataEmpty={({ data }) => data.length === 0}
        noDataFallback={list(<ChoiceResultsEmpty />)}
      >
        {({ data, meta }) => (
          <>
            {list(
              data.map(choice => (
                <ComboboxItem
                  key={choice.value}
                  value={choice.value}
                >
                  <span className="flex min-w-0 flex-col">
                    <span>{choice.label}</span>
                    {choice.description && (
                      <span className="text-muted-foreground text-xs font-normal">
                        {choice.description}
                      </span>
                    )}
                  </span>
                </ComboboxItem>
              )),
            )}
            <div className="flex justify-center empty:hidden">
              <PageControls
                meta={meta}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type SelectedChoiceProps<TQueryFnData, TError, TQueryKey extends QueryKey> = {
  options: UseSuspenseQueryOptions<TQueryFnData, TError, string | undefined, TQueryKey>
}

const SelectedChoiceError = () => <span className="truncate">{m['errors.title']()}</span>

export function SelectedChoice<
  TQueryFnData,
  TError = DefaultError,
  TQueryKey extends QueryKey = QueryKey,
>({ options }: SelectedChoiceProps<TQueryFnData, TError, TQueryKey>) {
  return (
    <SuspenseQueryWrapper
      fallback={<Skeleton className="h-4 w-24" />}
      errorFallback={() => <SelectedChoiceError />}
    >
      <SuspenseQuery
        options={options}
        isDataEmpty={label => label === undefined}
        noDataFallback={<span className="truncate">{m['common.unavailable']()}</span>}
      >
        {label => <span className="truncate">{label}</span>}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
