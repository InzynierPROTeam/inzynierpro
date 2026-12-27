import { getPathCatalogueQueryOptions } from '@inzpro/queries/modules/admin-path-catalogue/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { CatalogueEntries } from './CatalogueEntries'
import { CataloguePaths } from './CataloguePaths'

const CatalogueSkeleton = () => (
  <>
    <Skeleton className="h-48 w-full" />
    <Skeleton className="h-64 w-full" />
  </>
)

export const PathCatalogueSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-6">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['pathCatalogue.title']()}</SectionHeaderTitle>
        </SectionHeaderContent>
        <SectionHeaderActions>
          <Button render={<Link to="/path-catalogue/add" />}>
            <Plus />
            {m['pathCatalogue.addPath']()}
          </Button>
        </SectionHeaderActions>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<CatalogueSkeleton />}>
        <SuspenseQuery
          options={getPathCatalogueQueryOptions(apiHttpClient, session.user.id)}
          isDataEmpty={() => false}
        >
          {catalogue => (
            <>
              <CataloguePaths catalogue={catalogue} />
              <CatalogueEntries catalogue={catalogue} />
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
