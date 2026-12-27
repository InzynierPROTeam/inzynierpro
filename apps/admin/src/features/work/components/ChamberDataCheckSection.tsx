import { workKindChamberDataCheck } from '@inzpro/domain/modules/work-items/work-item'
import {
  getChamberDataCheckQueryOptions,
  getWorkItemQueryOptions,
} from '@inzpro/queries/modules/work-items/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { detailRoute } from '../utils'
import { ChamberDataCheckLinks } from './ChamberDataCheckLinks'

export const ChamberDataCheckSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <SuspenseQueryWrapper fallback={null}>
      <SuspenseQuery
        options={getWorkItemQueryOptions(apiHttpClient, session.user.id, { params })}
        isDataEmpty={() => false}
      >
        {item => item.kind === workKindChamberDataCheck && <ChamberDataCheckRecords />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const ChamberDataCheckRecords = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = detailRoute.useParams()

  return (
    <section
      aria-labelledby="work-records"
      className="app-layout-section gap-4"
    >
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle id="work-records">{m['work.recordsToCheck']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-9 w-64" />}>
        <SuspenseQuery
          options={getChamberDataCheckQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={() => false}
        >
          {check => <ChamberDataCheckLinks check={check} />}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
