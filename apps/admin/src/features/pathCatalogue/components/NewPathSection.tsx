import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { BackLink } from '~admin/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { NewPathForm } from './NewPathForm'

export const NewPathSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/path-catalogue' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['pathCatalogue.addPath']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-48 w-full max-w-2xl" />}>
        <SuspenseQuery
          options={getPathCatalogueQueryOptions(apiHttpClient, session.user.id)}
          isDataEmpty={() => false}
        >
          {catalogue => <NewPathForm catalogue={catalogue} />}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
