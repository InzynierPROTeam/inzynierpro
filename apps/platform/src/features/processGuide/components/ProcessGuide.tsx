import { processGuideQueryOptions } from '@inzpro/queries/modules/qualification-process/queries'
import { formatDate } from '@inzpro/utils/date'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { DistrictChamberBanner } from './DistrictChamberBanner'
import { ProcessGuideTimeline } from './ProcessGuideTimeline'
import { QualificationChecklistCard } from './QualificationChecklistCard'

export const ProcessGuide = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper>
      <SuspenseQuery
        isDataEmpty={() => false}
        options={processGuideQueryOptions(apiHttpClient, session.user.id, {
          params: { qualificationPathId: selectedPath.id },
        })}
      >
        {guide => (
          <div className="flex flex-col gap-8">
            <p className="text-muted-foreground">
              {guide.examSession.name}, egzamin pisemny{' '}
              <time dateTime={guide.examSession.writtenAt}>
                {!guide.examSession.isConfirmed && '~'}
                {formatDate(guide.examSession.writtenAt)}
              </time>
              {guide.districtChamber && ` · ${guide.districtChamber.name}`}
            </p>
            {guide.districtChamber === null && <DistrictChamberBanner />}
            <div className="flex items-start gap-8 max-lg:flex-col max-lg:items-stretch">
              <ProcessGuideTimeline
                stages={guide.stages}
                currentPosition={guide.currentPosition}
                today={guide.today}
              />
              <aside className="sticky top-24 w-88 shrink-0 max-lg:static max-lg:w-auto">
                <QualificationChecklistCard />
              </aside>
            </div>
          </div>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
