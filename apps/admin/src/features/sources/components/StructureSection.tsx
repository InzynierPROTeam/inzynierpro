import type { SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { DocumentSectionsResponse } from '@inzpro/api-contracts/modules/learning-content/responses'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import {
  getEditionQueryOptions,
  getEditionSectionsQueryOptions,
} from '@inzpro/queries/modules/admin-sources/queries'
import { DocumentOutline } from '@inzpro/ui/components/document-outline'
import { documentTree, DocumentUnits, scrollToUnit } from '@inzpro/ui/components/document-units'
import { Empty, EmptyTitle } from '@inzpro/ui/components/empty'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { useQueryClient } from '@tanstack/react-query'
import { Match } from 'effect'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { editionRouteApi } from '../utils'
import { TreeEditor } from './TreeEditor'
import { UnitSearch } from './UnitSearch'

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
      <SuspenseQueryWrapper fallback={<EditorSkeleton />}>
        <SuspenseQuery
          options={getEditionSectionsQueryOptions(apiHttpClient, session.user.id, { params })}
          isDataEmpty={() => false}
        >
          {data => (
            <>
              <SuspenseQueryWrapper fallback={<EditorSkeleton />}>
                <SuspenseQuery
                  options={getEditionQueryOptions(apiHttpClient, session.user.id, { params })}
                  isDataEmpty={() => false}
                >
                  {edition =>
                    Match.value(edition.publishedAt === null).pipe(
                      Match.when(true, () => <TreeEditor tree={data} />),
                      Match.when(false, () => <UnitSearch documentId={edition.documentId} />),
                      Match.exhaustive,
                    )
                  }
                </SuspenseQuery>
              </SuspenseQueryWrapper>
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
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

const EditorSkeleton = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = editionRouteApi.useParams()

  const edition = useQueryClient().getQueryData<typeof SourceEdition.Type>(
    adminSourcesKeys.getEdition(session.user.id, { params }),
  )

  if (edition?.publishedAt) {
    return null
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Skeleton className="h-14.5 w-full rounded-xl" />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-1 basis-52 flex-col items-start gap-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-9 w-full" />
        </div>
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-9 w-40" />
      </div>
    </div>
  )
}
