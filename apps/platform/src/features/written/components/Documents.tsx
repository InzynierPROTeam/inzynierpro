import { documentsInfiniteQueryOptions } from '@inzpro/queries/modules/written-study/queries'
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
import { BookOpen, CircleAlert } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { DocumentItem, DocumentItemSkeleton } from './DocumentItem'

export const Documents = () => (
  <ItemGroup render={<ul />}>
    <SuspenseQueryWrapper
      fallback={<DocumentsSkeleton />}
      errorFallback={({ reset }) => <DocumentsError reset={reset} />}
    >
      <DocumentsContent />
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const DocumentsContent = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={documentsInfiniteQueryOptions(apiHttpClient, user.id, {
        query: {},
        params: { qualificationPathId: selectedPath.id },
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={<DocumentsEmpty />}
    >
      {({ data, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(document => (
              <DocumentItem
                key={document.id}
                document={document}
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

const DocumentsSkeleton = () => (
  <>
    <DocumentItemSkeleton />
    <DocumentItemSkeleton />
    <DocumentItemSkeleton />
  </>
)

const DocumentsEmpty = () => (
  <li>
    <Empty className="w-full max-w-2xl self-center">
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <BookOpen />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Brak dokumentów</EmptyTitle>
        <EmptyDescription>
          Dokumenty dla Twojej ścieżki nauki nie są jeszcze dostępne.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </li>
)

type DocumentsErrorProps = { reset: () => void }

const DocumentsError: React.FC<DocumentsErrorProps> = ({ reset }) => (
  <li>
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
        <EmptyTitle>Nie udało się wczytać dokumentów</EmptyTitle>
        <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={reset}>Spróbuj ponownie</Button>
      </EmptyContent>
    </Empty>
  </li>
)
