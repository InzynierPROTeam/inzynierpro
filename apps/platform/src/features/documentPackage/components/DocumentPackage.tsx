import { documentPackageCandidatesQueryOptions } from '@inzpro/queries/modules/learning-content/queries'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Library } from 'lucide-react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { PackageBuilder } from './PackageBuilder'
import { PackageSummarySkeleton } from './PackageSummary'

export const DocumentPackage = () => (
  <SuspenseQueryWrapper fallback={<DocumentPackageSkeleton />}>
    <DocumentPackageContent />
  </SuspenseQueryWrapper>
)

const DocumentPackageContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={documentPackageCandidatesQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
      })}
      isDataEmpty={data => data.documents.length === 0}
      noDataFallback={<EmptyDocumentPackage />}
    >
      {({ documents }) => <PackageBuilder candidates={documents} />}
    </SuspenseQuery>
  )
}

const DocumentPackageSkeleton = () => (
  <div className="flex gap-10 @max-4xl:flex-col">
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <TextSkeleton
        size="sm"
        className="w-16"
      />
      <div className="flex flex-col gap-4">
        <PackageItemSkeleton />
        <PackageItemSkeleton />
      </div>
    </div>
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <TextSkeleton
        size="base"
        className="w-44"
      />
      <div className="flex flex-col gap-4">
        <PackageItemSkeleton />
        <PackageItemSkeleton />
      </div>
      <PackageSummarySkeleton />
      <Skeleton className="h-9 w-44 self-center rounded-full" />
    </div>
  </div>
)

const PackageItemSkeleton = () => (
  <div className="bg-background/50 flex items-start gap-3.5 rounded-2xl px-4 py-3.5">
    <Skeleton className="size-4 shrink-0 rounded" />
    <div className="flex flex-1 flex-col gap-1.5">
      <TextSkeleton
        size="sm"
        className="max-w-sm"
      />
      <TextSkeleton
        size="sm"
        className="w-48"
      />
    </div>
  </div>
)

const EmptyDocumentPackage = () => (
  <Empty className="w-full max-w-2xl self-center">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Library />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Brak dokumentów</EmptyTitle>
      <EmptyDescription>
        Dokumenty źródłowe dla Twojej ścieżki nie są jeszcze dostępne.
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
)
