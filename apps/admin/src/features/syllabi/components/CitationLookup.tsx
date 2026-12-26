import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { lookupCitationQueryOptions } from '@inzpro/queries/modules/admin-syllabi/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

type CitationLookupProps = { identifier: EliIdentifier }

const NotFound = () => <p className="text-destructive text-sm">{m['syllabi.citationUnknown']()}</p>

export const CitationLookup = ({ identifier }: CitationLookupProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      key={identifier}
      fallback={<Skeleton className="h-4 w-48" />}
      errorFallback={() => <NotFound />}
    >
      <SuspenseQuery
        options={lookupCitationQueryOptions(apiHttpClient, session.user.id, {
          query: { citation: identifier },
        })}
        isDataEmpty={() => false}
      >
        {citation => <p className="text-muted-foreground text-sm">{citation.title}</p>}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
