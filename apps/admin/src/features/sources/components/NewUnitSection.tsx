import { getEditionSectionsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { useNavigate } from '@tanstack/react-router'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { newUnitRouteApi } from '../utils'
import { DraftStructureSection } from './DraftStructureSection'
import { UnitForm } from './UnitForm'

export const NewUnitSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = newUnitRouteApi.useParams()
  const { address } = newUnitRouteApi.useSearch()
  const navigate = useNavigate()
  const close = () => void navigate({ to: '/sources/editions/$editionId', params, replace: true })

  return (
    <DraftStructureSection
      fallback={<UnitSkeleton />}
      title={m['sources.addUnit']()}
    >
      <SuspenseQueryWrapper fallback={<UnitSkeleton />}>
        <SuspenseQuery
          options={getEditionSectionsQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={() => false}
        >
          {tree => (
            <div className="w-full max-w-2xl">
              <UnitForm
                unit={undefined}
                initialAddress={address ?? ''}
                warnings={tree.warnings}
                position={1}
                close={close}
              />
            </div>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </DraftStructureSection>
  )
}

const UnitSkeleton = () => (
  <div className="flex w-full max-w-2xl flex-col gap-4">
    <div className="grid min-w-0 gap-4 sm:grid-cols-2">
      <Skeleton className="h-14.5 w-full" />
      <Skeleton className="h-14.5 w-full" />
      <Skeleton className="h-14.5 w-full" />
      <Skeleton className="h-14.5 w-full" />
      <Skeleton className="h-14.5 w-full" />
      <Skeleton className="h-6 w-32 self-center" />
    </div>
    <Skeleton className="h-48 w-full" />
    <div className="flex flex-wrap gap-2">
      <Skeleton className="h-9 w-32" />
      <Skeleton className="h-9 w-20" />
    </div>
  </div>
)
