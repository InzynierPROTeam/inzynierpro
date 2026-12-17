import type {
  SourceEdition,
  SourceEditions,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { PageNumber } from '@inzpro/domain/common/pagination'
import { listEditionsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { Empty, EmptyTitle } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { useState } from 'react'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { EditionImpactForm } from './EditionImpactForm'

type EditionImpactChoicesProps = { edition: typeof SourceEdition.Type; close: () => void }

export const EditionImpactChoices = ({ edition, close }: EditionImpactChoicesProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const [page, setPage] = useState<PageNumber | undefined>()
  const changePage = (next: number) => setPage(PageNumber.make(next))

  const choices = {
    ...listEditionsQueryOptions(apiHttpClient, session.user.id, {
      params: { documentId: edition.documentId },
      query: { page },
    }),
    select: (result: typeof SourceEditions.Type) => ({
      ...result,
      data: result.data.filter(item => item.id !== edition.id),
    }),
  }

  return (
    <SuspenseQueryWrapper fallback={<ImpactFormSkeleton />}>
      <SuspenseQuery
        options={choices}
        isDataEmpty={() => false}
      >
        {editions => (
          <>
            {editions.data.length === 0 ? (
              <NoEditions />
            ) : (
              <EditionImpactForm
                key={editions.meta.page}
                edition={edition}
                editions={editions.data}
                close={close}
              />
            )}
            <PageControls
              meta={editions.meta}
              onPageChange={changePage}
            />
          </>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const ImpactFormSkeleton = () => (
  <div className="flex flex-col gap-4">
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-9 w-full" />
    </div>
    <Skeleton className="h-9 w-full" />
  </div>
)

const NoEditions = () => (
  <Empty>
    <EmptyTitle>{m['sources.impactNoEditions']()}</EmptyTitle>
  </Empty>
)
