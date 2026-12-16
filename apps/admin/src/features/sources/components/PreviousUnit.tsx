import type {
  DocumentSection,
  EditionTree,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { getEditionSectionsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { UnitBody, isOutlineUnit } from '@inzpro/ui/components/document-units'
import { Empty, EmptyTitle } from '@inzpro/ui/components/empty'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

type PreviousUnitProps = { editionId: DocumentEditionId; address: DocumentSectionAddress }

export const PreviousUnit = ({ editionId, address }: PreviousUnitProps) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <aside className="flex min-w-0 flex-col gap-3 rounded-xl border p-4 wrap-anywhere">
      <h3 className="font-semibold">{m['sources.previousUnit']()}</h3>
      <SuspenseQueryWrapper fallback={<PreviousUnitSkeleton />}>
        <SuspenseQuery
          options={{
            ...getEditionSectionsQueryOptions(apiHttpClient, session.user.id, {
              params: { editionId },
            }),
            select: (data: typeof EditionTree.Type) =>
              data.sections.find(row => row.address === address) ?? null,
          }}
          isDataEmpty={(row: DocumentSection | null) => row === null}
          noDataFallback={<EmptyPreviousUnit />}
        >
          {row =>
            row && (
              <>
                {!isOutlineUnit(row) && row.title && <h4>{row.title}</h4>}
                <UnitBody
                  section={row}
                  heading="h4"
                />
              </>
            )
          }
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </aside>
  )
}

const PreviousUnitSkeleton = () => (
  <div className="flex flex-col gap-2">
    <Skeleton className="h-5 w-1/3" />
    <Skeleton className="h-5 w-full" />
  </div>
)

const EmptyPreviousUnit = () => (
  <Empty>
    <EmptyTitle>{m['sources.noPrevious']()}</EmptyTitle>
  </Empty>
)
