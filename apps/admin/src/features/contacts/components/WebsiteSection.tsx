import { WebsitePayload } from '@inzpro/api-contracts/modules/admin-contacts/requests'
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

import { useEditWebsiteMutation } from '../hooks/useEditWebsiteMutation'
import { WebsiteForm } from './WebsiteForm'

const route = getRouteApi(
  '/_authenticated/_staff/chamber-contacts/$ownerKind/$ownerId_/websites/$websiteId',
)

export const WebsiteSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { websiteId, ...params } = route.useParams()
  const edit = useEditWebsiteMutation()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chamber-contacts/$ownerKind/$ownerId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['contacts.editWebsite']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-96 w-full" />}>
        <SuspenseQuery
          options={{
            ...getChamberContactsQueryOptions(apiHttpClient, session.user.id, { params }),
            select: (data: ManagedChamberContacts) =>
              data.websites.find(({ id }) => id === websiteId),
          }}
          isDataEmpty={website => !website}
          noDataFallback={<EmptyMessage title={m['records.notFound']()} />}
        >
          {website =>
            website && (
              <WebsiteForm
                key={website.id}
                website={website}
                pending={edit.isPending}
                save={async entry =>
                  edit.mutateAsync({
                    params: { websiteId },
                    payload: Schema.decodeSync(WebsitePayload)(entry),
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
