import type { ManagedChambers } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { getManagedChambersQueryOptions } from '@inzpro/queries/modules/admin-chambers/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

type ManagedChambersDataProps = { children: (chambers: ManagedChambers) => React.ReactElement }

export const ManagedChambersData = ({ children }: ManagedChambersDataProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full max-w-2xl" />}>
      <SuspenseQuery
        options={getManagedChambersQueryOptions(apiHttpClient, session.user.id)}
        isDataEmpty={() => false}
      >
        {children}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
