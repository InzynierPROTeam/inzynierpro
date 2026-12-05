import { checklistHistoryInfiniteQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { formatDate } from '@inzpro/utils/date'
import { Check, Circle } from 'lucide-react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { ChecklistProgress } from './ChecklistProgress'

export const ChecklistHistoryDialog = () => (
  <Dialog>
    <DialogTrigger
      render={
        <Button
          variant="outline"
          size="sm"
          className="self-start"
        />
      }
    >
      Poprzednie listy
    </DialogTrigger>
    <DialogContent className="max-h-[85vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Poprzednie listy formalności</DialogTitle>
        <DialogDescription>
          Listy z wcześniejszych sesji egzaminacyjnych, w stanie z chwili zmiany sesji.
        </DialogDescription>
      </DialogHeader>
      <ChecklistHistory />
    </DialogContent>
  </Dialog>
)

const ChecklistHistory = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-32" />}>
      <SuspenseInfiniteQuery
        options={checklistHistoryInfiniteQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: {},
        })}
        isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
        noDataFallback={
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Brak poprzednich list</EmptyTitle>
              <EmptyDescription>
                Poprzednia lista pojawi się tu po zmianie sesji egzaminacyjnej.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        }
      >
        {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
          <div className="flex flex-col gap-6">
            {data.pages
              .flatMap(page => page.data)
              .map(checklist => (
                <section
                  key={checklist.id}
                  aria-label={checklist.examSession.name}
                  className="flex flex-col gap-3"
                >
                  <h3 className="font-semibold">{checklist.examSession.name}</h3>
                  <p className="text-muted-foreground text-xs">
                    Lista z{' '}
                    <time dateTime={checklist.createdAt}>{formatDate(checklist.createdAt)}</time>
                  </p>
                  <ChecklistProgress entries={checklist.entries} />
                  <ul className="flex flex-col gap-2">
                    {checklist.entries.map(entry => (
                      <li
                        key={entry.id}
                        className="flex items-start gap-3 text-sm"
                      >
                        {entry.tickedAt === null ? (
                          <Circle
                            aria-label="Niezaznaczone"
                            className="text-muted-foreground mt-0.5 size-4 shrink-0"
                          />
                        ) : (
                          <Check
                            aria-label="Zaznaczone"
                            className="text-primary mt-0.5 size-4 shrink-0"
                          />
                        )}
                        <span>{entry.text}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            <InfiniteQueryFooter
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              isFetchNextPageError={isFetchNextPageError}
              fetchNextPage={fetchNextPage}
            />
          </div>
        )}
      </SuspenseInfiniteQuery>
    </SuspenseQueryWrapper>
  )
}
