import type { GetPathScopeRes } from '@inzpro/api-client/modules/learning-content'
import { pathScopeQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import { Alert, AlertDescription, AlertTitle } from '@inzpro/ui/components/alert'
import { CircleCheck, Info } from 'lucide-react'
import { RecoveringQuery } from '~platform/components/RecoveringQuery'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { actsStatusMessage, standardsStatusMessage } from '../utils'

type ActsStatusProps = { status: NonNullable<GetPathScopeRes['acts']> }

const ActsStatus = ({ status }: ActsStatusProps) => {
  const { title, description } = actsStatusMessage(status)
  const Icon = status.isCurrent ? CircleCheck : Info

  return (
    <Alert>
      <Icon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  )
}

export const PathScopeNotice = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const options = pathScopeQueryOptions(apiHttpClient, user.id, {
    params: { qualificationPathId: selectedPath.id },
  })

  const statuses = ({ acts, standards }: GetPathScopeRes) =>
    (acts !== null || standards !== null) && (
      <div className="flex flex-col gap-2">
        {acts !== null && <ActsStatus status={acts} />}
        {standards !== null && (
          <p className="text-muted-foreground px-4 text-sm">{standardsStatusMessage(standards)}</p>
        )}
      </div>
    )

  return (
    <SuspenseQueryWrapper
      fallback={null}
      errorFallback={() => (
        <RecoveringQuery
          options={options}
          fallback={null}
        >
          {statuses}
        </RecoveringQuery>
      )}
    >
      <SuspenseQuery
        options={options}
        isDataEmpty={({ acts, standards }) => acts === null && standards === null}
        noDataFallback={null}
      >
        {statuses}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
