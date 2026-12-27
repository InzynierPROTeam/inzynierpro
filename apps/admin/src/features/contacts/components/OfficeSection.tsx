import { OfficePayload } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import type { ManagedChamberContacts } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { getChamberContactsQueryOptions } from '@inzpro/queries/modules/admin-contacts/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { getRouteApi } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useEditOfficeMutation } from '../hooks/useEditOfficeMutation'
import { OfficeForm } from './OfficeForm'

const route = getRouteApi(
  '/_authenticated/_staff/chamber-contacts/$ownerKind/$ownerId_/offices/$officeId',
)

export const OfficeSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { officeId, ...params } = route.useParams()
  const edit = useEditOfficeMutation()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chamber-contacts/$ownerKind/$ownerId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['contacts.editOffice']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full" />}>
        <SuspenseQuery
          options={{
            ...getChamberContactsQueryOptions(apiHttpClient, session.user.id, { params }),
            select: (data: ManagedChamberContacts) =>
              data.offices.find(({ id }) => id === officeId),
          }}
          isDataEmpty={office => !office}
          noDataFallback={<EmptyMessage title={m['records.notFound']()} />}
        >
          {office =>
            office && (
              <OfficeForm
                key={office.id}
                office={office}
                pending={edit.isPending}
                save={async entry =>
                  edit.mutateAsync({
                    params: { officeId },
                    payload: Schema.decodeSync(OfficePayload)(entry),
                  })
                }
              />
            )
          }
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}
