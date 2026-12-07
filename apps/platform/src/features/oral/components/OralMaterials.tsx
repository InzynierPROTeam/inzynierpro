import { oralMaterialsInfiniteQueryOptions } from '@inzpro/queries/modules/oral-study/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@inzpro/ui/components/empty'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { ItemGroup } from '@inzpro/ui/components/item'
import { CircleAlert, Mic2 } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { OralCategoryItem, OralCategoryItemSkeleton } from './OralCategoryItem'

export const OralMaterials = () => (
  <ItemGroup render={<ul />}>
    <SuspenseQueryWrapper
      fallback={<OralMaterialsSkeleton />}
      errorFallback={({ reset }) => <OralMaterialsError reset={reset} />}
    >
      <OralMaterialsContent />
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const OralMaterialsContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={oralMaterialsInfiniteQueryOptions(apiHttpClient, user.id, {
        query: {},
        params: { qualificationPathId: selectedPath.id },
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={<OralMaterialsEmpty />}
    >
      {({ data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(category => (
              <OralCategoryItem
                key={category.id}
                category={category}
              />
            ))}
          {(hasNextPage || isFetchingNextPage || isFetchNextPageError) && (
            <li className="flex flex-col">
              <InfiniteQueryFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                fetchNextPage={fetchNextPage}
              />
            </li>
          )}
        </>
      )}
    </SuspenseInfiniteQuery>
  )
}

const OralMaterialsSkeleton = () => (
  <>
    <OralCategoryItemSkeleton />
    <OralCategoryItemSkeleton />
    <OralCategoryItemSkeleton />
  </>
)

const OralMaterialsEmpty = () => (
  <Empty className="w-full max-w-2xl self-center">
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <Mic2 />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Brak materiałów</EmptyTitle>
      <EmptyDescription>
        Materiały do egzaminu ustnego nie są jeszcze dostępne dla Twojej ścieżki nauki.
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
)

type OralMaterialsErrorProps = { reset: () => void }

const OralMaterialsError: React.FC<OralMaterialsErrorProps> = ({ reset }) => (
  <Empty
    role="alert"
    className="w-full max-w-2xl self-center"
  >
    <EmptyHeader>
      <EmptyMedia>
        <IconWrapper>
          <CircleAlert />
        </IconWrapper>
      </EmptyMedia>
      <EmptyTitle>Nie udało się wczytać kategorii</EmptyTitle>
      <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button onClick={reset}>Spróbuj ponownie</Button>
    </EmptyContent>
  </Empty>
)
