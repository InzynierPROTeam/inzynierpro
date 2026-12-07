import type { ProcessGuideResponse } from '@inzpro/api-contracts/modules/qualification-process/responses'
import { processGuideQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import { ListChecks } from 'lucide-react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

export const ProcessGuideCard = () => (
  <Card
    size="xs"
    role="region"
    aria-labelledby="process-guide-title"
    className="flex-row items-center justify-between max-sm:flex-col max-sm:items-stretch"
  >
    <CardHeader className="flex min-w-0 flex-1 items-center gap-3 max-sm:flex-col max-sm:items-start">
      <IconWrapper
        size="sm"
        variant="primary-soft"
      >
        <ListChecks aria-hidden="true" />
      </IconWrapper>
      <div className="flex w-full min-w-0 flex-col gap-0.5">
        <CardTitle id="process-guide-title">Przewodnik i checklista</CardTitle>
        <NextProcessStep />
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

const nextStage = (guide: ProcessGuideResponse) => {
  const stage = guide.stages.at(guide.currentPosition)

  return stage === undefined ? null : { number: guide.currentPosition + 1, name: stage.name }
}

const NextProcessStep = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<NextProcessStepSkeleton />}
      errorFallback={() => <CardDescription>Nie udało się wczytać przewodnika.</CardDescription>}
    >
      <SuspenseQuery
        options={{
          ...processGuideQueryOptions(apiHttpClient, session.user.id, {
            params: { qualificationPathId: selectedPath.id },
          }),
          select: nextStage,
        }}
        isDataEmpty={(stage): stage is null => stage === null}
        noDataFallback={
          <CardDescription>
            Wszystkie terminy w procesie uzyskania uprawnień już minęły.
          </CardDescription>
        }
      >
        {stage => (
          <CardDescription className="truncate">
            Następny krok: {stage.number}. {stage.name}
          </CardDescription>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const NextProcessStepSkeleton = () => (
  <TextSkeleton
    size="sm"
    className="w-64 max-w-full"
  />
)
