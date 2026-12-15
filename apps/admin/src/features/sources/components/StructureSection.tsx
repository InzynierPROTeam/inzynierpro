import type { DocumentSectionsResponse } from '@inzpro/api-contracts/modules/learning-content/responses'
import { getEditionSectionsQueryOptions } from '@inzpro/queries/modules/admin-sources/queries'
import { DocumentOutline } from '@inzpro/ui/components/document-outline'
import { documentTree, DocumentUnits, scrollToUnit } from '@inzpro/ui/components/document-units'
import { Empty, EmptyTitle } from '@inzpro/ui/components/empty'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { editionRouteApi } from '../utils'

const selectTree = (data: typeof DocumentSectionsResponse.Type) => documentTree(data.sections)

export const StructureSection = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = editionRouteApi.useParams()

  return (
    <section className="app-layout-section gap-6">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle>{m['sources.structure']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper fallback={<StructureSkeleton />}>
        <SuspenseQuery
          options={{
            ...getEditionSectionsQueryOptions(apiHttpClient, session.user.id, { params }),
            select: selectTree,
          }}
          isDataEmpty={tree => tree.size === 0}
          noDataFallback={<EmptyStructure />}
        >
          {tree => (
            <>
              <DocumentOutline
                tree={tree}
                label={m['content.outline']()}
                closeLabel={m['common.close']()}
                unitLink={unit => (
                  <button
                    type="button"
                    onClick={() => scrollToUnit(unit)}
                  />
                )}
              />
              <article className="relative flex min-w-0 flex-col gap-6 wrap-anywhere">
                <DocumentUnits
                  tree={tree}
                  unitProps={() => ({ className: 'scroll-mt-20' })}
                />
              </article>
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </section>
  )
}

const StructureSkeleton = () => (
  <div className="flex flex-col gap-6">
    <Skeleton className="size-9 rounded-full" />
    <Skeleton className="h-5 w-full" />
    <Skeleton className="h-5 w-2/3" />
  </div>
)

const EmptyStructure = () => (
  <Empty>
    <EmptyTitle>{m['sources.noStructure']()}</EmptyTitle>
  </Empty>
)
