import type { GeneralChamberParams } from '@inzpro/api-contracts/modules/admin-process/requests'
import type { ManagedProcess } from '@inzpro/api-contracts/modules/admin-process/responses'
import { getChamberProcessQueryOptions } from '@inzpro/queries/modules/admin-process/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

type ManagedProcessDataProps = {
  params: typeof GeneralChamberParams.Type
  isDataEmpty?: (process: ManagedProcess) => boolean
  children: (process: ManagedProcess) => React.ReactElement
}

export const ManagedProcessData = ({
  params,
  isDataEmpty = () => false,
  children,
}: ManagedProcessDataProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-48 w-full" />}>
      <SuspenseQuery
        options={getChamberProcessQueryOptions(apiHttpClient, session.user.id, { params })}
        isDataEmpty={isDataEmpty}
      >
        {children}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
