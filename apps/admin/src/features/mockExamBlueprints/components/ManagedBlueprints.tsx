import type { ManagedExamBlueprints } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { getManagedExamBlueprintsQueryOptions } from '@inzpro/queries/modules/admin-exam-blueprints/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

type ManagedBlueprintsProps = { children: (data: ManagedExamBlueprints) => React.ReactElement }

export const ManagedBlueprints = ({ children }: ManagedBlueprintsProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full" />}>
      <SuspenseQuery
        options={getManagedExamBlueprintsQueryOptions(apiHttpClient, session.user.id)}
        isDataEmpty={() => false}
      >
        {children}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
