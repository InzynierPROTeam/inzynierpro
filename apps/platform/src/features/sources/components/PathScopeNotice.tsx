import type { GetPathScopeRes } from '@inzpro/api-client/modules/learning-content'
import { pathScopeQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import { Alert, AlertDescription } from '@inzpro/ui/components/alert'
import { Info } from 'lucide-react'
import { RecoveringQuery } from '~platform/components/RecoveringQuery'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { unpublishedListNotice } from '../utils'

export const PathScopeNotice = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const options = pathScopeQueryOptions(apiHttpClient, user.id, {
    params: { qualificationPathId: selectedPath.id },
  })

  const noticeAlert = ({ notice }: GetPathScopeRes) =>
    notice !== null && (
      <Alert>
        <Info aria-hidden="true" />
        <AlertDescription>{unpublishedListNotice(notice.listLabel)}</AlertDescription>
      </Alert>
    )

  return (
    <SuspenseQueryWrapper
      fallback={null}
      errorFallback={() => (
        <RecoveringQuery
          options={options}
          fallback={null}
        >
          {noticeAlert}
        </RecoveringQuery>
      )}
    >
      <SuspenseQuery
        options={options}
        isDataEmpty={({ notice }) => notice === null}
        noDataFallback={null}
      >
        {noticeAlert}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
