import type { ExamBlueprintOptions } from '@inzpro/api-contracts/modules/exam-blueprints/responses'
import { getExamBlueprintOptionsQueryOptions } from '@inzpro/queries/modules/admin-exam-blueprints/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

type BlueprintOptionsProps = { children: (options: ExamBlueprintOptions) => React.ReactElement }

const BlueprintOptionsSkeleton = () => (
  <div className="flex w-full max-w-2xl flex-col gap-4">
    <Skeleton className="h-16 w-full" />
    <Skeleton className="h-16 w-full" />
    <Skeleton className="h-48 w-full" />
    <Skeleton className="h-9 w-32" />
  </div>
)

export const BlueprintOptions = ({ children }: BlueprintOptionsProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<BlueprintOptionsSkeleton />}>
      <SuspenseQuery
        options={getExamBlueprintOptionsQueryOptions(apiHttpClient, session.user.id)}
        isDataEmpty={() => false}
      >
        {children}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
