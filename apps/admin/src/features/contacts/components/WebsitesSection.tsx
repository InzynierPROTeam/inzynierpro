import { getChamberContactsQueryOptions } from '@inzpro/queries/modules/admin-contacts/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { contactsRouteApi } from '../utils'
import { NewWebsite } from './NewWebsite'
import { WebsiteCard } from './WebsiteCard'

export const WebsitesSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = contactsRouteApi.useParams()

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-medium">{m['contacts.websites']()}</h2>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-48 w-full" />}>
        <SuspenseQuery
          options={getChamberContactsQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={() => false}
        >
          {({ websites }) => (
            <ul className="flex min-w-0 flex-col gap-3">
              {websites.map(website => (
                <WebsiteCard
                  key={website.id}
                  website={website}
                />
              ))}
            </ul>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
      <NewWebsite params={params} />
    </div>
  )
}
