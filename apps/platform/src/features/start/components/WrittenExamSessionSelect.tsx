import type { GoalOptionsResponse } from '@inzpro/api-contracts/modules/preparation/responses'
import { maximumPageLimit, PageLimit } from '@inzpro/domain/common/pagination'
import { goalOptionsQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { Button } from '@inzpro/ui/components/button'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { formatDate } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

type WrittenExamSessionSelectProps = {
  value: string
  onValueChange: (value: string) => void
  onBlur: () => void
  disabled: boolean
  invalid: boolean
}

export const WrittenExamSessionSelect = (props: WrittenExamSessionSelectProps) => (
  <SuspenseQueryWrapper
    fallback={<WrittenExamSessionSelectSkeleton />}
    errorFallback={({ reset }) => <WrittenExamSessionsError reset={reset} />}
  >
    <WrittenExamSessionOptions {...props} />
  </SuspenseQueryWrapper>
)

const WrittenExamSessionOptions = ({
  value,
  onValueChange,
  onBlur,
  disabled,
  invalid,
}: WrittenExamSessionSelectProps) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const handleValueChange = (selected: string | null) => onValueChange(selected ?? '')

  const selectSessionOptions = ({ data }: typeof GoalOptionsResponse.Type) =>
    data
      .filter(session => session.id !== selectedPath.goal.examSessionId)
      .map(session => ({
        value: session.id,
        label: joinWithDivider(
          [session.name, `${session.isConfirmed ? '' : '~'}${formatDate(session.writtenAt)}`],
          ' · ',
        ),
      }))

  return (
    <SuspenseQuery
      options={{
        ...goalOptionsQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
          query: { limit: PageLimit.make(maximumPageLimit) },
        }),
        select: selectSessionOptions,
      }}
      isDataEmpty={items => items.length === 0}
      noDataFallback={<NoOtherExamSessions />}
    >
      {items => (
        <Select
          items={items}
          value={value || null}
          onValueChange={handleValueChange}
          disabled={disabled}
        >
          <SelectTrigger
            id="exam-session-date"
            className="w-full"
            aria-invalid={invalid}
            onBlur={onBlur}
          >
            <SelectValue placeholder="Wybierz sesję" />
          </SelectTrigger>
          <SelectContent>
            {items.map(item => (
              <SelectItem
                key={item.value}
                value={item.value}
              >
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </SuspenseQuery>
  )
}

const WrittenExamSessionSelectSkeleton = () => <Skeleton className="h-9 w-full rounded-3xl" />

const NoOtherExamSessions = () => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>Brak innych dostępnych terminów</EmptyTitle>
    </EmptyHeader>
  </Empty>
)

type WrittenExamSessionsErrorProps = { reset: () => void }

const WrittenExamSessionsError = ({ reset }: WrittenExamSessionsErrorProps) => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyTitle>Nie udało się wczytać terminów</EmptyTitle>
    </EmptyHeader>
    <EmptyContent>
      <Button
        type="button"
        variant="outline"
        onClick={reset}
      >
        Spróbuj ponownie
      </Button>
    </EmptyContent>
  </Empty>
)
