import { processGuideQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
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
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { CircleAlert } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { DistrictChamberBanner } from './DistrictChamberBanner'
import { ProcessGuideTimeline, ProcessGuideTimelineSkeleton } from './ProcessGuideTimeline'
import { QualificationChecklistCard } from './QualificationChecklistCard'

export const ProcessGuide = () => (
  <div className="flex flex-col gap-8">
    <SuspenseQueryWrapper
      fallback={<ProcessGuideExamSessionSkeleton />}
      errorFallback={() => <ProcessGuideExamSessionError />}
    >
      <ProcessGuideExamSession />
    </SuspenseQueryWrapper>
    <div className="flex items-start gap-8 max-lg:flex-col max-lg:items-stretch">
      <SuspenseQueryWrapper
        fallback={<ProcessGuideTimelineSkeleton />}
        errorFallback={({ reset }) => <ProcessGuideStagesError reset={reset} />}
      >
        <ProcessGuideStages />
      </SuspenseQueryWrapper>
      <aside className="sticky top-24 w-88 shrink-0 max-lg:static max-lg:w-auto">
        <QualificationChecklistCard />
      </aside>
    </div>
  </div>
)

const ProcessGuideExamSession = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      isDataEmpty={() => false}
      options={processGuideQueryOptions(apiHttpClient, session.user.id, {
        params: { qualificationPathId: selectedPath.id },
      })}
    >
      {guide => (
        <>
          <p className="text-muted-foreground">
            {guide.examSession.name}, egzamin pisemny{' '}
            <time dateTime={guide.examSession.writtenAt}>
              {!guide.examSession.isConfirmed && '~'}
              {formatDate(guide.examSession.writtenAt)}
            </time>
            {guide.districtChamber && ` · ${guide.districtChamber.name}`}
          </p>
          {guide.districtChamber === null && <DistrictChamberBanner />}
        </>
      )}
    </SuspenseQuery>
  )
}

const ProcessGuideExamSessionSkeleton = () => <TextSkeleton className="w-72 max-w-full" />

const ProcessGuideExamSessionError = () => (
  <p className="text-muted-foreground">Nie udało się wczytać sesji egzaminacyjnej.</p>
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
  <Empty
    role="alert"
    className="min-w-0 flex-1"
  >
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
