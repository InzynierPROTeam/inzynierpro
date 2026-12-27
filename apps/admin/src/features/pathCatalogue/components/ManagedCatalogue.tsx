import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

type ManagedCatalogueProps = { children: (catalogue: PathCatalogue) => React.ReactElement }

export const ManagedCatalogue = ({ children }: ManagedCatalogueProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-48 w-full max-w-2xl" />}>
      <SuspenseQuery
        options={getPathCatalogueQueryOptions(apiHttpClient, session.user.id)}
        isDataEmpty={() => false}
      >
        {children}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
