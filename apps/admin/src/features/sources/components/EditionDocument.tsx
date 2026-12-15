import { type SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import { getDocumentQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

type EditionDocumentProps = { edition: typeof SourceEdition.Type }

export const EditionDocument = ({ edition }: EditionDocumentProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-5 w-40" />}>
      <SuspenseQuery
        options={getDocumentQueryOptions(apiHttpClient, session.user.id, {
          params: { documentId: edition.documentId },
        })}
        isDataEmpty={() => false}
      >
        {doc => <p className="text-muted-foreground wrap-anywhere">{doc.title}</p>}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
