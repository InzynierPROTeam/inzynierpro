import { getSyllabusOptionsQueryOptions } from '@inzpro/queries/modules/admin-syllabi/queries'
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

import { NewSeriesForm } from './NewSeriesForm'

export const NewSeriesSection = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/syllabi' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['syllabi.addSeries']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-48 w-full max-w-2xl" />}>
        <SuspenseQuery
          options={getSyllabusOptionsQueryOptions(apiHttpClient, session.user.id)}
          isDataEmpty={() => false}
        >
          {options => <NewSeriesForm chambers={options.chambers} />}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
