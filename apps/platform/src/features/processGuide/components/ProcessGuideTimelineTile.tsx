import { processGuideQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
import { Button } from '@inzpro/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { CircleAlert } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { ProcessGuideTimeline, ProcessGuideTimelineSkeleton } from './ProcessGuideTimeline'

export const ProcessGuideTimelineTile = () => (
  <Card
    role="region"
    aria-labelledby="process-guide-timeline-title"
    className="min-w-0 @3xl:flex-2"
  >
    <CardHeader>
      <CardTitle id="process-guide-timeline-title">
        <h2>Etapy i terminy</h2>
      </CardTitle>
    </CardHeader>
    <CardContent className="px-0">
      <SuspenseQueryWrapper
        fallback={<ProcessGuideTimelineSkeleton />}
        errorFallback={({ reset }) => <ProcessGuideStagesError reset={reset} />}
      >
        <ProcessGuideStages />
      </SuspenseQueryWrapper>
    </CardContent>
  </Card>
)

const ProcessGuideStages = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      isDataEmpty={() => false}
      options={processGuideQueryOptions(apiHttpClient, session.user.id, {
        params: { qualificationPathId: selectedPath.id },
      })}
    >
      {guide => (
        <ProcessGuideTimeline
          stages={guide.stages}
          currentPosition={guide.currentPosition}
          today={guide.today}
        />
      )}
    </SuspenseQuery>
  )
}

type ProcessGuideStagesErrorProps = { reset: () => void }

const ProcessGuideStagesError: React.FC<ProcessGuideStagesErrorProps> = ({ reset }) => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleAlert />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie udało się wczytać etapów</EmptyTitle>
      <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={reset}>Spróbuj ponownie</Button>
    </EmptyContent>
  </Empty>
)
