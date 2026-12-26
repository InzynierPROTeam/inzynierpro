import { pathScopeQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import { Alert, AlertDescription } from '@inzpro/ui/components/alert'
import { Info } from 'lucide-react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { unpublishedListNotice } from '../utils'

export const PathScopeNotice = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={null}
      errorFallback={() => null}
    >
      <SuspenseQuery
        options={pathScopeQueryOptions(apiHttpClient, user.id, {
          params: { qualificationPathId: selectedPath.id },
        })}
        isDataEmpty={({ notice }) => notice === null}
        noDataFallback={null}
      >
        {({ notice }) =>
          notice !== null && (
            <Alert>
              <Info aria-hidden="true" />
              <AlertDescription>{unpublishedListNotice(notice.listLabel)}</AlertDescription>
            </Alert>
          )
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
