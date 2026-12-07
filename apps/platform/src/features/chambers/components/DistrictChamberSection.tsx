import { myChamberQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { MapPinned } from 'lucide-react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { type ChamberDetails, districtChamberDetails } from '../utils'
import { ChamberCard, ChamberCardSkeleton } from './ChamberCard'
import { ChooseDistrictChamberDialog } from './ChooseDistrictChamberDialog'

export const DistrictChamberSection = () => (
  <section
    aria-labelledby="district-chamber-title"
    className="app-layout-section @container gap-8"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="district-chamber-title"
          render={<h2 />}
        >
          Izba okręgowa
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Izba, w której składasz wniosek i zdajesz egzamin. Wybór dotyczy tylko tej ścieżki nauki.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <DistrictChamberCard />
  </section>
)

const DistrictChamberCard = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<ChamberCardSkeleton />}>
      <SuspenseQuery
        options={{
          ...myChamberQueryOptions(apiHttpClient, session.user.id, {
            params: { qualificationPathId: selectedPath.id },
          }),
          select: districtChamberDetails,
        }}
        isDataEmpty={(chamber: ChamberDetails | null): chamber is null => chamber === null}
        noDataFallback={<NoDistrictChamber />}
      >
        {chamber => (
          <ChamberCard
            chamber={chamber}
            action={
              <ChooseDistrictChamberDialog
                trigger={
                  <Button
                    variant="outline"
                    size="sm"
                  >
                    Zmień izbę
                  </Button>
                }
              />
            }
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const NoDistrictChamber = () => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <MapPinned />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie wybrano izby okręgowej</EmptyTitle>
      <EmptyDescription>
        Wybierz swoją izbę, aby zobaczyć jej strony i dane kontaktowe.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <ChooseDistrictChamberDialog trigger={<Button>Wybierz izbę</Button>} />
    </EmptyContent>
  </Empty>
)
