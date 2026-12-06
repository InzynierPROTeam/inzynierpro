import {
  checklistQueryOptions,
  processGuideQueryOptions,
} from '@inzpro/queries/modules/qualification-process/queries'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardFooter } from '@inzpro/ui/components/card'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { NextStepSummary } from './NextStepSummary'

export const NextStepTileContent = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()
  const req = { params: { qualificationPathId: selectedPath.id } }

  return (
    <>
      <CardContent>
        <SuspenseQueryWrapper fallback={<Skeleton className="h-20" />}>
          <SuspenseQuery
            isDataEmpty={() => false}
            options={processGuideQueryOptions(apiHttpClient, session.user.id, req)}
          >
            {guide => (
              <SuspenseQuery
                isDataEmpty={() => false}
                options={checklistQueryOptions(apiHttpClient, session.user.id, req)}
              >
                {checklist => (
                  <NextStepSummary
                    stages={guide.stages}
                    currentPosition={guide.currentPosition}
                    entries={checklist.entries}
                  />
                )}
              </SuspenseQuery>
            )}
          </SuspenseQuery>
        </SuspenseQueryWrapper>
      </CardContent>
      <CardFooter className="mt-auto *:flex-1">
        <Button
          nativeButton={false}
          variant="outline"
          render={<Link to="/przewodnik" />}
        >
          Otwórz przewodnik
        </Button>
      </CardFooter>
    </>
  )
}
