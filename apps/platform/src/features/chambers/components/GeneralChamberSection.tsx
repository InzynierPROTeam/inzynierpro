import { myChamberQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Link } from '@tanstack/react-router'
import { Route } from 'lucide-react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { generalChamberDetails } from '../utils'
import { ChamberCard, ChamberCardSkeleton } from './ChamberCard'

export const GeneralChamberSection = () => (
  <section
    aria-labelledby="general-chamber-title"
    className="app-layout-section @container gap-8"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="general-chamber-title"
          render={<h1 />}
        >
          Izba krajowa
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Ogólnopolski samorząd zawodowy Twojej specjalności. Tu znajdziesz jego strony i dane
          kontaktowe.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <ProcessGuideCard />
    <GeneralChamberCard />
  </section>
)

const GeneralChamberCard = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<ChamberCardSkeleton />}>
      <SuspenseQuery
        options={{
          ...myChamberQueryOptions(apiHttpClient, session.user.id, {
            params: { qualificationPathId: selectedPath.id },
          }),
          select: generalChamberDetails,
        }}
        isDataEmpty={() => false}
      >
        {chamber => <ChamberCard chamber={chamber} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const ProcessGuideCard = () => (
  <Card
    size="xs"
    className="flex-row items-center justify-between max-sm:flex-col max-sm:items-stretch"
  >
    <CardHeader className="flex min-w-0 flex-1 items-center gap-3 max-sm:flex-col max-sm:items-start">
      <IconWrapper
        size="sm"
        variant="primary-soft"
      >
        <Route aria-hidden="true" />
      </IconWrapper>
      <div className="flex min-w-0 flex-col gap-0.5">
        <CardTitle>Sprawdź, na jakim etapie jesteś</CardTitle>
        <CardDescription>
          Przewodnik pokazuje etapy i terminy uzyskania uprawnień oraz to, co masz już za sobą.
        </CardDescription>
      </div>
    </CardHeader>
    <CardFooter className="max-sm:self-end">
      <Button
        size="sm"
        variant="outline"
        nativeButton={false}
        render={<Link to="/przewodnik" />}
      >
        Otwórz przewodnik
      </Button>
    </CardFooter>
  </Card>
)
