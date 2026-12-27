import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { getManagedOralCategoriesQueryOptions } from '@inzpro/queries/modules/admin-oral-categories/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

type ManagedCategoriesProps = { children: (data: ManagedOralCategories) => React.ReactElement }

const CategoriesSkeleton = () => (
  <div className="flex flex-col gap-3">
    <Skeleton className="h-16 w-full" />
    <Skeleton className="h-16 w-full" />
    <Skeleton className="h-16 w-full" />
  </div>
)

export const ManagedCategories = ({ children }: ManagedCategoriesProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<CategoriesSkeleton />}>
      <SuspenseQuery
        options={getManagedOralCategoriesQueryOptions(apiHttpClient, session.user.id)}
        isDataEmpty={() => false}
      >
        {children}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
