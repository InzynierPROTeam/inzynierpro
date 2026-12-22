import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { myChamberQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { useCurrentTime } from '@inzpro/react-utils/current-time'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { ItemGroup } from '@inzpro/ui/components/item'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate, formatRelativeDate } from '@inzpro/utils/date'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { joinWithDivider } from '@inzpro/utils/string'
import { CalendarDays, MapPin } from 'lucide-react'
import type React from 'react'
import { CardSubsection } from '~platform/components/CardSubsection'
import { DetailItem } from '~platform/components/DetailItem'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { ChooseDistrictChamberDialog } from '~platform/features/chambers/components/ChooseDistrictChamberDialog'
import { districtChamberAddress } from '~platform/features/chambers/utils'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { OralExamDateDialog } from '~platform/features/processGuide/components/OralExamDateDialog'
import { apiHttpClient } from '~platform/lib/api-client'

import { WrittenExamDateDialog } from './WrittenExamDateDialog'

export const ExamSessionCard = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold">
          <h3>{selectedPath.goal.sessionName}</h3>
        </CardTitle>
        <CardDescription>
          {joinWithDivider(
            [
              selectedPath.specialization.name,
              selectedPath.qualificationKind.name,
              selectedPath.qualificationScope.name,
            ],
            ' · ',
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-8">
        {hasExamAccess(selectedPath.accessScope, writtenExamAccess) && <WrittenExamDetails />}
        {hasExamAccess(selectedPath.accessScope, oralExamAccess) && <OralExamDetails />}
      </CardContent>
    </Card>
  )
}

const WrittenExamDetails = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <CardSubsection title="Egzamin pisemny">
      <ItemGroup render={<ul />}>
        <ExamDateItem
          label={
            selectedPath.goal.sessionIsConfirmed ? 'Data egzaminu' : 'Orientacyjna data egzaminu'
          }
          date={selectedPath.goal.writtenAt}
          action={
            <WrittenExamDateDialog
              trigger={
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Zmień datę egzaminu pisemnego"
                >
                  Zmień
                </Button>
              }
            />
          }
        />
        <ExamPlaceItem />
      </ItemGroup>
    </CardSubsection>
  )
}

const OralExamDetails = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const { oralExamDate, oralPlanningAt } = selectedPath.goal

  return (
    <CardSubsection title="Egzamin ustny">
      <ItemGroup render={<ul />}>
        <ExamDateItem
          label={oralExamDate === null ? 'Orientacyjna data egzaminu' : 'Data egzaminu'}
          date={oralExamDate ?? oralPlanningAt}
          action={
            <OralExamDateDialog
              trigger={
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={
                    oralExamDate === null
                      ? 'Ustaw termin egzaminu ustnego'
                      : 'Zmień termin egzaminu ustnego'
                  }
                >
                  {oralExamDate === null ? 'Ustaw' : 'Zmień'}
                </Button>
              }
            />
          }
        />
        <ExamPlaceItem />
      </ItemGroup>
    </CardSubsection>
  )
}

type ExamDateItemProps = {
  label: string
  date: UtcIsoDateTime
  action?: React.ReactNode
}

const ExamDateItem: React.FC<ExamDateItemProps> = ({ label, date, action }) => {
  const now = useCurrentTime()

  return (
    <DetailItem
      icon={<CalendarDays />}
      label={label}
      action={action}
    >
      <time dateTime={date}>{formatDate(date)}</time> · {formatRelativeDate(date, now)}
    </DetailItem>
  )
}

const ExamPlaceItem = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()
  const { districtChamber } = selectedPath

  return (
    <DetailItem
      icon={<MapPin />}
      label={districtChamber?.name ?? 'Izba okręgowa'}
      action={
        <ChooseDistrictChamberDialog
          trigger={
            <Button
              variant="ghost"
              size="sm"
              aria-label={
                districtChamber === null ? 'Wybierz izbę okręgową' : 'Zmień izbę okręgową'
              }
            >
              {districtChamber === null ? 'Wybierz' : 'Zmień'}
            </Button>
          }
        />
      }
    >
      {districtChamber === null ? 'Nie wybrano izby' : <DistrictChamberAddress />}
    </DetailItem>
  )
}

const DistrictChamberAddress = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<DistrictChamberAddressSkeleton />}
      errorFallback={() => 'Nie udało się wczytać adresu izby'}
    >
      <SuspenseQuery
        options={{
          ...myChamberQueryOptions(apiHttpClient, session.user.id, {
            params: { qualificationPathId: selectedPath.id },
          }),
          select: districtChamberAddress,
        }}
        isDataEmpty={(address): address is null => address === null}
        noDataFallback="Nie mamy jeszcze adresu tej izby"
      >
        {address => address}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const DistrictChamberAddressSkeleton = () => (
  <TextSkeleton
    size="sm"
    leading="snug"
    className="w-56 max-w-full"
  />
)
