import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { favoriteQuestionsInfiniteQueryOptions } from '@inzpro/queries/modules/written-study/queries'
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
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import { CircleAlert } from 'lucide-react'
import type React from 'react'
import { InfiniteQueryFooter } from '~platform/components/InfiniteQueryFooter'
import { QuestionDocumentLabel } from '~platform/components/QuestionDocumentLabel'
import { QuestionListItem, QuestionListItemSkeleton } from '~platform/components/QuestionListItem'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { apiHttpClient } from '~platform/lib/api-client'

import { NoFavoriteQuestions } from './NoFavoriteQuestions'

type FavoriteQuestionListProps = { documentId?: ReferenceDocumentId }

export const FavoriteQuestionList: React.FC<FavoriteQuestionListProps> = ({ documentId }) => (
  <ItemGroup render={<ul />}>
    <SuspenseQueryWrapper
      fallback={<FavoriteQuestionListSkeleton documentId={documentId} />}
      errorFallback={({ reset }) => <FavoriteQuestionListError reset={reset} />}
    >
      <FavoriteQuestionListContent documentId={documentId} />
    </SuspenseQueryWrapper>
  </ItemGroup>
)

const FavoriteQuestionListContent: React.FC<FavoriteQuestionListProps> = ({ documentId }) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseInfiniteQuery
      options={favoriteQuestionsInfiniteQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id },
        query: { documentId },
      })}
      isDataEmpty={data => data.pages.every(page => page.data.length === 0)}
      noDataFallback={<NoFavoriteQuestions isCategory={documentId !== undefined} />}
    >
      {({ data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError }) => (
        <>
          {data.pages
            .flatMap(page => page.data)
            .map(question => (
              <QuestionListItem
                key={question.questionId}
                link={
                  <Link
                    to="/pisemny/pytanie/$questionId"
                    params={{ questionId: question.questionId }}
                  />
                }
                isFavorite
                hasNote={question.hasNote}
                description={
                  documentId === undefined && <QuestionDocumentLabel document={question.document} />
                }
              >
                {question.body}
              </QuestionListItem>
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

const FavoriteQuestionListSkeleton: React.FC<FavoriteQuestionListProps> = ({ documentId }) => {
  const description = documentId === undefined && (
    <TextSkeleton
      size="xs"
      className="max-w-xs"
    />
  )

  return (
    <>
      <QuestionListItemSkeleton description={description} />
      <QuestionListItemSkeleton description={description} />
      <QuestionListItemSkeleton description={description} />
    </>
  )
}

type FavoriteQuestionListErrorProps = { reset: () => void }

const FavoriteQuestionListError: React.FC<FavoriteQuestionListErrorProps> = ({ reset }) => (
  <li>
    <Empty role="alert">
      <EmptyHeader>
        <EmptyMedia>
          <IconWrapper>
            <CircleAlert />
          </IconWrapper>
        </EmptyMedia>
        <EmptyTitle>Nie udało się wczytać ulubionych</EmptyTitle>
        <EmptyDescription>Spróbuj ponownie za chwilę.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={reset}>Spróbuj ponownie</Button>
      </EmptyContent>
    </Empty>
  </li>
)
