import { getSyllabusOptionsQueryOptions } from '@inzpro/queries/modules/admin-syllabi/queries'
import { Button } from '@inzpro/ui/components/button'
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { BackLink } from '~admin/components/BackLink'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { NewEditionForm } from './NewEditionForm'

const NoSeries = () => (
  <Empty>
    <EmptyHeader>
      <EmptyTitle>{m['syllabi.noSeries']()}</EmptyTitle>
    </EmptyHeader>
    <EmptyContent>
      <Button render={<Link to="/syllabi/add-series" />}>{m['syllabi.addSeries']()}</Button>
    </EmptyContent>
  </Empty>
)

const NewEditionSkeleton = () => (
  <div className="flex w-full max-w-2xl flex-col gap-4">
    <Skeleton className="h-16 w-full" />
    <Skeleton className="h-16 w-full" />
    <Skeleton className="h-16 w-full" />
    <Skeleton className="h-9 w-32" />
  </div>
)

export const NewEditionSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/syllabi' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['syllabi.addEdition']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<NewEditionSkeleton />}>
        <SuspenseQuery
          options={getSyllabusOptionsQueryOptions(apiHttpClient, session.user.id)}
          isDataEmpty={options => options.series.length === 0}
          noDataFallback={<NoSeries />}
        >
          {options => <NewEditionForm options={options} />}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
