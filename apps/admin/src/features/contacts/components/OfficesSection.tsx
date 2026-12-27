import { getChamberContactsQueryOptions } from '@inzpro/queries/modules/admin-contacts/queries'
import { Button } from '@inzpro/ui/components/button'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { contactsRouteApi } from '../utils'
import { OfficeCard } from './OfficeCard'

export const OfficesSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = contactsRouteApi.useParams()

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-medium">{m['contacts.offices']()}</h2>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-48 w-full" />}>
        <SuspenseQuery
          options={getChamberContactsQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={data => data.offices.length === 0}
        >
          {({ offices }) => (
            <ul className="flex min-w-0 flex-col gap-3">
              {offices.map(office => (
                <OfficeCard
                  key={office.id}
                  office={office}
                />
              ))}
            </ul>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
      <Button
        variant="outline"
        className="self-start"
        render={
          <Link
            to="/chambers/contacts/$ownerKind/$ownerId/add-office"
            params={params}
          />
        }
      >
        <Plus />
        {m['contacts.addOffice']()}
      </Button>
    </div>
  )
}
