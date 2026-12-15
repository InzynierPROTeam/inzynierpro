import type { SourceDocument } from '@inzpro/api-contracts/modules/learning-content/responses'
import { type SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import { getDocumentQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Match } from 'effect'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { CurrentEditionButton } from './CurrentEditionButton'

type CurrentEditionStatusProps = { edition: typeof SourceEdition.Type }

export const CurrentEditionStatus = ({ edition }: CurrentEditionStatusProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-9 w-40" />}>
      <SuspenseQuery
        options={{
          ...getDocumentQueryOptions(apiHttpClient, session.user.id, {
            params: { documentId: edition.documentId },
          }),
          select: (doc: typeof SourceDocument.Type) => doc.currentEditionId === edition.id,
        }}
        isDataEmpty={() => false}
      >
        {current =>
          Match.value(current).pipe(
            Match.when(true, () => <CurrentEditionLabel />),
            Match.when(false, () => <CurrentEditionButton />),
            Match.exhaustive,
          )
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const CurrentEditionLabel = () => <span className="text-primary">{m['sources.current']()}</span>
