import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { lookupCitationQueryOptions } from '@inzpro/queries/modules/admin-syllabi/queries'
import { Button } from '@inzpro/ui/components/button'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

type CitationLookupProps = { identifier: EliIdentifier }

const NotFound = () => <p className="text-destructive text-sm">{m['syllabi.citationUnknown']()}</p>

type UncheckedProps = { retry: () => void }

const Unchecked = ({ retry }: UncheckedProps) => (
  <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
    {m['syllabi.citationUnchecked']()}
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={retry}
    >
      {m['common.tryAgain']()}
    </Button>
  </p>
)

export const CitationLookup = ({ identifier }: CitationLookupProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      key={identifier}
      fallback={<Skeleton className="h-4 w-48" />}
      errorFallback={({ error, reset }) =>
        Predicate.isTagged(error, 'CitationUnavailable') ? (
          <Unchecked retry={reset} />
        ) : (
          <NotFound />
        )
      }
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
